"""Transport-free tests. No credentials, user config or real devices are loaded."""
import importlib.util
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import AsyncMock

class FakeChange:
    def __init__(self):
        self.calls = []
        self.send = AsyncMock()
    def hue_saturation(self, h, s): self.calls.append(('hsv',h,s)); return self
    def color_temperature(self, k): self.calls.append(('kelvin',k)); return self
    def brightness(self, b): self.calls.append(('brightness',b)); return self
    def on(self): self.calls.append(('on',)); return self
    def off(self): self.calls.append(('off',)); return self

fake_connect = AsyncMock()
fake_init = []
def fake_client(user, password, timeout_s):
    fake_init.append((user,password,timeout_s))
    return types.SimpleNamespace(l530=fake_connect)
sys.modules['tapo'] = types.SimpleNamespace(ApiClient=fake_client)
spec = importlib.util.spec_from_file_location('tapo_helper',Path(__file__).parent.parent/'scripts/tapo-device.py')
helper = importlib.util.module_from_spec(spec)
spec.loader.exec_module(helper)

class TapoHelperTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        fake_init.clear()
        self.info = types.SimpleNamespace(device_on=True,brightness=68,hue=210,saturation=100,color_temp=0,dynamic_light_effect_enable=False,dynamic_light_effect_id=None)
        self.change = FakeChange()
        self.dev = types.SimpleNamespace(get_device_info=AsyncMock(return_value=self.info),set=lambda:self.change)
        fake_connect.reset_mock(return_value=True,side_effect=True)
        fake_connect.return_value=self.dev
        self.payload={'host':'10.0.10.39','username':'fake','password':'PRIVATE_TEST_SECRET','command':None}
    async def test_read_color_is_normalized_and_secrets_never_returned(self):
        r=await helper.request(self.payload)
        self.assertTrue(r['ok']);self.assertEqual(r['state']['rgb'],[0,128,255]);self.assertNotIn('PRIVATE_TEST_SECRET',str(r));self.assertEqual(fake_init[0][2],3)
    async def test_white_and_dynamic_effect_are_distinct(self):
        self.info.color_temp=3200
        r=await helper.request(self.payload);self.assertEqual(r['state']['kelvin'],3200);self.assertEqual(r['state']['mode'],'white')
        self.info.dynamic_light_effect_enable=True;self.info.dynamic_light_effect_id='L1'
        r=await helper.request(self.payload);self.assertEqual(r['state']['mode'],'effect');self.assertIsNone(r['state']['rgb'])
    async def test_rgb_brightness_and_power_use_one_request_followed_by_read(self):
        self.payload['command']={'id':'tapo','rgb':[255,0,0],'brightness':45,'on':False}
        await helper.request(self.payload)
        self.assertEqual(self.change.calls,[('hsv',0,100),('brightness',45),('off',)]);self.change.send.assert_awaited_once_with(self.dev);self.dev.get_device_info.assert_awaited_once()
    async def test_brightness_only_preserves_color_mode(self):
        self.payload['command']={'id':'tapo','brightness':40}
        await helper.request(self.payload);self.assertEqual(self.change.calls,[('brightness',40)])
    async def test_white_temperature_and_brightness(self):
        self.payload['command']={'id':'tapo','kelvin':4500,'brightness':45,'on':True}
        await helper.request(self.payload);self.assertEqual(self.change.calls,[('kelvin',4500),('brightness',45),('on',)])
    async def test_invalid_destinations_never_connect(self):
        for ip in ('8.8.8.8','127.0.0.1','169.254.1.1','::1'):
            self.payload['host']=ip;self.assertEqual((await helper.request(self.payload))['code'],'invalid')
        fake_connect.assert_not_awaited()
    async def test_auth_lock_and_handshake_failures_are_sanitized(self):
        for token,code in [('TPAP_CREDENTIALS','auth'),('TPAP_AUTH_ATTEMPTS_LIMIT','locked'),('TPAP_HASH_MISMATCH','handshake'),('UNSUPPORTED_PROTOCOL','unsupported'),('timeout','timeout'),('transport','connection')]:
            fake_connect.side_effect=Exception(token+' PRIVATE_TEST_SECRET')
            self.assertEqual(await helper.request(self.payload),{'ok':False,'code':code})
    async def test_colorless_and_invalid_fields_are_not_invented(self):
        self.info.hue=None;self.info.saturation=None;self.info.brightness=0
        r=await helper.request(self.payload);self.assertEqual(r['state']['mode'],'unknown');self.assertIsNone(r['state']['rgb']);self.assertIsNone(r['state']['brightness'])

if __name__=='__main__': unittest.main()
