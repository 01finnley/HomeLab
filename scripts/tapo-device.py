#!/usr/bin/env python3
"""One bounded local KLAP/TPAP request. Credentials arrive on stdin only."""
import asyncio
import colorsys
import ipaddress
import json
import logging
import sys

logging.disable(logging.CRITICAL)

def emit(value):
    print(json.dumps(value, separators=(",", ":")), flush=True)

def integer(value, low, high):
    return type(value) is int and low <= value <= high

def kelvin_rgb(kelvin):
    import math
    t = max(1000, min(10000, kelvin)) / 100
    values = [255 if t <= 66 else 329.698727446 * (t - 60) ** -.1332047592,
              99.4708025861 * math.log(t) - 161.1195681661 if t <= 66 else 288.1221695283 * (t - 60) ** -.0755148492,
              255 if t >= 66 else 0 if t <= 19 else 138.5177312231 * math.log(t - 10) - 305.0447927307]
    return [round(max(0, min(255, x))) for x in values]

def error_code(error):
    # Match known library tokens only; never return raw exceptions or handshake data.
    text = str(error).upper()
    if any(token in text for token in ('AUTH_ATTEMPTS_LIMIT', 'ACCOUNT_LOCKED', 'TOO MANY AUTH')):
        return 'locked'
    if 'HASH_MISMATCH' in text:
        return 'handshake'
    if any(token in text for token in ('TPAP_CREDENTIALS', 'INVALID_CREDENTIAL', 'UNAUTHORIZED', 'AUTHENTICATION', 'LOGIN_ERROR', 'LOGIN FAILED')):
        return 'auth'
    if 'UNSUPPORTED' in text:
        return 'unsupported'
    if 'TIMEOUT' in text or 'TIMED OUT' in text:
        return 'timeout'
    return 'connection'

def light_state(info):
    if type(info.device_on) is not bool:
        raise ValueError('Invalid state')
    effect = ('Dynamic ' + str(info.dynamic_light_effect_id or 'effect'))[:60] if info.dynamic_light_effect_enable else None
    kelvin = info.color_temp if integer(info.color_temp, 1000, 10000) else None
    hue, saturation = info.hue, info.saturation
    rgb = None if effect else kelvin_rgb(kelvin) if kelvin else [round(x * 255) for x in colorsys.hsv_to_rgb(hue / 360, saturation / 100, 1)] if integer(hue, 0, 360) and integer(saturation, 0, 100) else None
    return {'on': info.device_on, 'brightness': info.brightness if integer(info.brightness, 1, 100) else None, 'rgb': rgb, 'kelvin': kelvin, 'mode': 'effect' if effect else 'white' if kelvin else 'color' if rgb else 'unknown', 'effect': effect}

async def request(data):
    try:
        host = ipaddress.ip_address(data['host'])
        if host.version != 4 or not any(host in ipaddress.ip_network(n) for n in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16')):
            return {'ok': False, 'code': 'invalid'}
        from tapo import ApiClient
    except ImportError:
        return {'ok': False, 'code': 'dependency'}
    except (KeyError, ValueError):
        return {'ok': False, 'code': 'invalid'}
    try:
        device = await ApiClient(data['username'], data['password'], timeout_s=3).l530(str(host))
        cmd = data.get('command')
        if cmd:
            # One device request applies all fields atomically, then read actual settings.
            change = device.set()
            if 'rgb' in cmd:
                h, s, _ = colorsys.rgb_to_hsv(*(x / 255 for x in cmd['rgb']))
                change = change.hue_saturation(round(h * 360) % 360, max(1, round(s * 100)))
            elif 'kelvin' in cmd:
                change = change.color_temperature(cmd['kelvin'])
            if 'brightness' in cmd:
                change = change.brightness(cmd['brightness'])
            if 'on' in cmd:
                change = change.on() if cmd['on'] else change.off()
            await change.send(device)
        return {'ok': True, 'state': light_state(await device.get_device_info())}
    except asyncio.TimeoutError:
        return {'ok': False, 'code': 'timeout'}
    except Exception as error:
        return {'ok': False, 'code': error_code(error)}

if __name__ == '__main__':
    try:
        payload = sys.stdin.buffer.readline(8193)
        if len(payload) > 8192:
            raise ValueError()
        data = json.loads(payload)
        emit(asyncio.run(asyncio.wait_for(request(data), timeout=12)))
    except (ValueError, KeyError, TypeError):
        emit({'ok': False, 'code': 'invalid'})
    except Exception:
        emit({'ok': False, 'code': 'timeout'})
