#!/usr/bin/env python3
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).with_name('summarize_live.py')
class SummaryTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.put('catalog-54.json', {'games':[{'slug':'engine','engine':'engine','expectedScore':320},{'slug':'legacy','engine':'legacy','expectedScore':300}]})
    def put(self, path, value):
        p=self.root/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(value))
    def run_summary(self, slug):
        return subprocess.run(['python3',str(SCRIPT),'--tools',str(self.root),slug],capture_output=True,text=True)
    def engine(self):
        vp={'errors':[],'steps':[{'step':1,'mode':'scene','keyboardHandles':1,'controls':1}], 'flowResult':{'score':320,'complete':True}}
        self.put('shots-live/engine/summary.json',{'target':'verified-local','viewports':{'phone':vp,'desktop':vp}})
        self.put('audit-live/engine.json',{'pages':{'phone':{'states':[{'problems':[]}]},'desktop':{'states':[{'problems':[]}]}}})
        p=self.root/'verify-live/engine.drag1.txt';p.parent.mkdir();p.write_text('OK no drag handle on this view\n')
    def test_missing_fails(self):
        r=self.run_summary('engine');self.assertEqual(r.returncode,1);self.assertIn('missing phone',r.stdout)
    def test_complete_engine_passes(self):
        self.engine();self.assertEqual(self.run_summary('engine').returncode,0)
    def test_missing_flow_fails(self):
        self.engine();p=self.root/'shots-live/engine/summary.json';d=json.loads(p.read_text());del d['viewports']['phone']['flowResult'];self.put(str(p.relative_to(self.root)),d)
        self.assertEqual(self.run_summary('engine').returncode,1)
    def test_partial_score_fails(self):
        self.engine();p=self.root/'shots-live/engine/summary.json';d=json.loads(p.read_text());d['viewports']['phone']['flowResult']['score']=240;self.put(str(p.relative_to(self.root)),d)
        self.assertEqual(self.run_summary('engine').returncode,1)
    def test_missing_drag_fails(self):
        self.engine();(self.root/'verify-live/engine.drag1.txt').unlink();self.assertEqual(self.run_summary('engine').returncode,1)
    def test_legacy_requires_both_viewports(self):
        v={'status':'PASS','final':{'score':300}}
        self.put('catalog-results/live/legacy/legacy.json',{'status':'PASS','target':'live','viewports':{'phone':v}})
        self.assertEqual(self.run_summary('legacy').returncode,1)
        self.put('catalog-results/live/legacy/legacy.json',{'status':'PASS','target':'live','viewports':{'phone':v,'desktop':v}})
        self.assertEqual(self.run_summary('legacy').returncode,0)
if __name__=='__main__':unittest.main()
