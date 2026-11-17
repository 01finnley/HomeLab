import importlib.util,pathlib,unittest,sys,types,io,json
spec=importlib.util.spec_from_file_location('lsc_helper',pathlib.Path(__file__).parents[1]/'scripts/lsc-device.py');helper=importlib.util.module_from_spec(spec);spec.loader.exec_module(helper)
DPS={'20':True,'21':'colour','22':500,'23':500,'24':'000003e803e8','25':'fixture-scene'}
class HelperTests(unittest.TestCase):
 def test_report(self):
  s=helper.decode(DPS);self.assertEqual(s['rgb'],[255,0,0]);self.assertEqual(s['brightness'],100);self.assertIsNone(helper.decode({**DPS,'21':'scene'})['rgb'])
 def test_commands(self):
  p=helper.command_dps({'on':True,'rgb':[0,0,255],'brightness':25},DPS);self.assertEqual(p,{'20':True,'21':'colour','24':'00f003e800fa'});self.assertEqual(helper.command_dps({'brightness':30},DPS),{'24':'000003e8012c'});self.assertEqual(helper.command_dps({'on':False},DPS),{'20':False})
 def test_no_unknown_dps(self):
  for dps in [{},{**DPS,'24':'bad'},{**DPS,'20':1},{**DPS,'24':'ffff03e803e8'}]:
   with self.assertRaises(ValueError):helper.decode(dps)
  for cmd in [{'host':'10.0.0.1'},{'rgb':[0,0,0]},{'brightness':True},{'brightness':101},{'on':'true'},{'kelvin':3200}]:
   with self.assertRaises(ValueError):helper.command_dps(cmd,DPS)
 def test_persistent_helper_restores_read_state_and_never_returns_key(self):
  writes=[]
  class Device:
   def __init__(self,*a,**kw):self.dps=dict(DPS)
   def set_socketPersistent(self,v):pass
   def set_socketTimeout(self,v):pass
   def set_socketRetryLimit(self,v):pass
   def status(self):return {'dps':dict(self.dps)}
   def set_multiple_values(self,values,nowait=False):writes.append(dict(values));self.dps.update(values);return {}
   def close(self):pass
  original_module=sys.modules.get('tinytuya');sys.modules['tinytuya']=types.SimpleNamespace(Device=Device);before_in,before_out=sys.stdin,sys.stdout
  secret='0123456789abcdef'
  requests=[{'id':1,'op':'init','host':'10.0.10.40','deviceID':'fixtureid','key':secret,'version':'3.3'},{'id':2,'op':'status'},{'id':3,'op':'stream','lease':'fixture','command':{'on':True,'rgb':[0,0,255],'brightness':30}},{'id':4,'op':'restore','lease':'fixture','restoreData':DPS}]
  try:
   sys.stdin=io.StringIO('\n'.join(map(json.dumps,requests)));sys.stdout=io.StringIO();helper.run();output=sys.stdout.getvalue()
  finally:
   sys.stdin,sys.stdout=before_in,before_out
   if original_module is None:del sys.modules['tinytuya']
   else:sys.modules['tinytuya']=original_module
  reports=[json.loads(line) for line in output.splitlines()];self.assertTrue(all(r['ok'] for r in reports),[(r['id'],r.get('code')) for r in reports]);self.assertNotIn(secret,output);self.assertEqual(writes[-1],DPS);self.assertEqual(reports[-1]['state']['rgb'],[255,0,0])
if __name__=='__main__':unittest.main()
