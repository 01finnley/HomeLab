"""Local-only persistent Tuya light adapter. Secrets arrive on stdin, never argv."""
import sys,json,colorsys,ipaddress,math

def integer(value,low,high):
    return type(value) is int and low <= value <= high

def decode(dps):
    if not isinstance(dps,dict) or type(dps.get('20')) is not bool or dps.get('21') not in ('white','colour','scene','music'):
        raise ValueError('unsupported')
    colour=dps.get('24');hsv=None
    if isinstance(colour,str) and len(colour)==12:
        try:hsv=[int(colour[i:i+4],16) for i in (0,4,8)]
        except ValueError:pass
    if hsv is None or not integer(hsv[0],0,360) or not all(integer(n,0,1000) for n in hsv[1:]):
        raise ValueError('unsupported')
    rgb=[round(n*255) for n in colorsys.hsv_to_rgb(hsv[0]/360,hsv[1]/1000,hsv[2]/1000)] if dps['21']=='colour' else None
    bright=hsv[2] if dps['21']=='colour' else dps.get('22')
    return dict(on=dps['20'],brightness=max(1,round(bright/10)) if integer(bright,0,1000) else None,rgb=rgb,kelvin=None,mode='color' if dps['21']=='colour' else 'white' if dps['21']=='white' else 'effect',effect=dps['21'] if dps['21'] in ('scene','music') else None)

def command_dps(command,dps):
    if not isinstance(command,dict) or not command or any(k not in ('on','rgb','brightness') for k in command):raise ValueError('command')
    state=decode(dps);out={}
    if 'on' in command:
        if type(command['on']) is not bool:raise ValueError('command')
        out['20']=command['on']
    if 'brightness' in command and not integer(command['brightness'],1,100):raise ValueError('command')
    if 'rgb' in command:
        rgb=command['rgb']
        if not isinstance(rgb,list) or len(rgb)!=3 or not all(integer(n,0,255) for n in rgb) or max(rgb)==0:raise ValueError('command')
        h,s,_=colorsys.rgb_to_hsv(*[n/255 for n in rgb]);v=command.get('brightness',state['brightness'] or 50)*10
        out.update({'21':'colour','24':f'{round(h*360):04x}{round(s*1000):04x}{v:04x}'})
    elif 'brightness' in command:
        if dps['21']=='colour':out['24']=dps['24'][:8]+f'{command["brightness"]*10:04x}'
        elif dps['21']=='white':out['22']=command['brightness']*10
        else:raise ValueError('unsupported')
    return out

def run():
    device=None;dps=None;original=None;lease=None
    for line in sys.stdin:
        if len(line)>16384:break
        request_id=None
        try:
            req=json.loads(line);request_id=req.get('id');op=req.get('op')
            if type(request_id) is not int:raise ValueError('request')
            if op=='init':
                import tinytuya
                host=ipaddress.ip_address(req.get('host',''))
                if host.version!=4 or not any(host in ipaddress.ip_network(n) for n in ('10.0.0.0/8','172.16.0.0/12','192.168.0.0/16')):raise ValueError('config')
                key=req.get('key','');identifier=req.get('deviceID','');version=req.get('version')
                if not isinstance(key,str) or len(key.encode())!=16 or not isinstance(identifier,str) or not identifier or len(identifier)>128 or version not in ('3.3','3.4','3.5'):raise ValueError('config')
                device=tinytuya.Device(identifier,str(host),key,version=float(version));device.set_socketPersistent(True);device.set_socketTimeout(1);device.set_socketRetryLimit(0);response={'ok':True}
            elif device is None:raise ValueError('config')
            elif op=='status':
                result=device.status()
                if not isinstance(result,dict) or 'Error' in result or 'dps' not in result:raise ValueError('connection')
                dps=result['dps'];response={'ok':True,'state':decode(dps),'dps':{k:v for k,v in dps.items() if k in ('20','21','22','23','24','25') and isinstance(v,(str,int,bool)) and len(str(v))<=2048}}
            elif op in ('command','stream','restore'):
                if dps is None:raise ValueError('connection')
                decode(dps)
                if op=='stream' and req.get('lease')!=lease:
                    lease=req.get('lease');original={k:v for k,v in dps.items() if k in ('20','21','22','23','24','25') and isinstance(v,(str,int,bool)) and len(str(v))<=2048}
                if op=='restore':
                    saved=req.get('restoreData',original)
                    if not isinstance(saved,dict) or not saved or any(k not in ('20','21','22','23','24','25') or not isinstance(v,(str,int,bool)) or len(str(v))>2048 for k,v in saved.items()):raise ValueError('lease')
                    decode(saved);values=saved
                else:values=command_dps(req.get('command'),dps)
                result=device.set_multiple_values(values,nowait=False)
                if not isinstance(result,dict) or 'Error' in result:raise ValueError('connection')
                dps={**dps,**values}
                if op=='command':
                    result=device.status()
                    if not isinstance(result,dict) or 'Error' in result or 'dps' not in result:raise ValueError('connection')
                    dps=result['dps']
                response={'ok':True,'state':decode(dps),'dps':{k:v for k,v in dps.items() if k in ('20','21','22','23','24','25') and isinstance(v,(str,int,bool)) and len(str(v))<=2048}}
            else:raise ValueError('request')
        except ImportError:response={'ok':False,'code':'dependency'}
        except ValueError as e:response={'ok':False,'code':str(e) if str(e) in ('unsupported','command','config','lease') else 'connection'}
        except Exception:response={'ok':False,'code':'connection'}
        response['id']=request_id;print(json.dumps(response,separators=(',',':')),flush=True)
    if device:
        try:device.close()
        except Exception:pass
if __name__=='__main__':run()
