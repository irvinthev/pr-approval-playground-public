import json, hashlib, copy, sys
from pathlib import Path
from collections import Counter
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.exceptions import InvalidSignature
P=Path(__file__).parent
protocol=json.loads((P/'protocol.json').read_text())
# Deliberately public test keys. Never use outside this synthetic fixture.
roles=['provider','governance','observer','builder','billing']
keys={r:Ed25519PrivateKey.from_private_bytes(hashlib.sha256(('DR01-fixture-'+r).encode()).digest()) for r in roles}
pub={r:k.public_key() for r,k in keys.items()}
def canon(obj): return json.dumps(obj,sort_keys=True,separators=(',',':')).encode()
def digest(s): return hashlib.sha256(s.encode()).hexdigest()
def seal(role,obj): return {'issuer':role,'payload':copy.deepcopy(obj),'signature':keys[role].sign(canon(obj)).hex()}
def verify(obj,role):
    if not obj or obj.get('issuer')!=role: return None
    try: pub[role].verify(bytes.fromhex(obj['signature']),canon(obj['payload']));return obj['payload']
    except (InvalidSignature,KeyError,TypeError,ValueError): return None
A,B,M=map(digest,['source A','source B','legitimate transformed source M'])
X,Y=map(digest,['artifact X','artifact Y'])
def fixture(id):
    dec={'id':'decision-017','actor':'reviewer-agent','mechanism':'delegated judgment','time':120,'candidate':A,'owner':'billing-owner','delegation':'scope-1','policy':'P7','context':'R2','validation':'V4','result':'approve','execution_status':'executed','event':'e1'}
    gov={'policy_history':[{'id':'P6','from':0,'until':100},{'id':'P7','from':100,'until':200}], 'delegation':'scope-1','owner':'billing-owner','actor':'reviewer-agent','mechanism':'delegated judgment','context':'R2','validation':'V4','contexts':['R2'],'validations':['V4']}
    observed=[{'id':'e1','decision':'decision-017','artifact':X,'target':'billing'}]
    feed=copy.deepcopy(observed);build={'source':A,'artifact':X,'target':'billing','mapping':None};outcome={'decision':'decision-017','new_annual_cents':100000,'renewal_cents':90000}
    if id=='D02': dec.pop('actor')
    if id=='D03': dec['policy']='P6'
    if id=='D04': observed[0]['artifact']=Y;feed=copy.deepcopy(observed)
    if id=='D05': observed.append({'id':'e2','decision':'other','artifact':Y,'target':'billing'})
    if id=='D06': gov['contexts']=[]
    if id=='D07': build['source']=M;build['mapping']={'from':A,'to':M,'authorized':True}
    if id=='D08': dec.update(execution_status='no_execution',event=None);observed=[];feed=[];build=None;outcome=None
    if id=='D09': dec['result']='deny'
    if id=='D10': outcome['new_annual_cents']=90000
    if id=='D11': observed=None
    if id=='D13': feed.append(copy.deepcopy(feed[0]))
    if id=='D14': dec.pop('event')
    packet={'provider':seal('provider',{'decision':dec,'feed':feed}),'governance':seal('governance',gov),'observer':seal('observer',observed) if observed is not None else None,'builder':seal('builder',build) if build is not None else None,'billing':seal('billing',outcome) if outcome is not None else None}
    if id=='D12': packet['provider']['payload']['decision']['owner']='tampered'
    return packet

def evaluate(p):
    provider=verify(p['provider'],'provider');g=verify(p['governance'],'governance');o=verify(p['observer'],'observer');b=verify(p['builder'],'builder');out=verify(p['billing'],'billing');d=provider['decision'] if provider is not None else None
    record='I';authority='I';lineage='I';population='I';outcome='I'
    if d is not None:
        core=['id','actor','mechanism','time','candidate','owner','delegation','policy','context','validation','result','execution_status']
        if all(d.get(k) is not None for k in core) and (d['execution_status']=='no_execution' or (d['execution_status']=='executed' and d.get('event'))):record='S'
        if g is not None and all(d.get(k) is not None for k in ['actor','mechanism','time','owner','delegation','policy','context','validation']):
            active=[x['id'] for x in g['policy_history'] if x['from']<=d['time']<x['until']]
            if len(active)==1:
                if d['policy']!=active[0] or any(d[k]!=g[k] for k in ['actor','mechanism','owner','delegation','context','validation']):authority='C'
                elif d['context'] in g['contexts'] and d['validation'] in g['validations']:authority='S'
        if o is not None:
            if d.get('execution_status')=='no_execution':lineage='C' if any(x['decision']==d['id'] for x in o) else 'N'
            elif d.get('event'):
                matches=[x for x in o if x['id']==d['event']]
                if len(matches)==1:
                    e=matches[0]
                    if d['result']!='approve' or e['decision']!=d['id']:lineage='C'
                    elif b is not None:
                        mapping=b.get('mapping') or {}
                        source_ok=b['source']==d['candidate'] or (mapping.get('from')==d['candidate'] and mapping.get('to')==b['source'] and mapping.get('authorized') is True)
                        lineage='S' if source_ok and b['artifact']==e['artifact'] and b['target']==e['target'] else 'C'
            # Scope is finite fixture records; matching cannot prove real population completeness.
            f=provider['feed'];fc=Counter(x['id'] for x in f);oc=Counter(x['id'] for x in o)
            population='S' if fc==oc and all(n==1 for n in fc.values()) and {canon(x) for x in f}=={canon(x) for x in o} else 'C'
    if out is not None:outcome='S' if (out['new_annual_cents'],out['renewal_cents'])==(100000,90000) else 'C'
    elif d is not None and d.get('execution_status')=='no_execution' and lineage=='N':outcome='N'
    # Weak baseline: provider says approve and validation exists; no independent check or signature verification.
    raw=p['provider']['payload']['decision'];naive=raw.get('result')=='approve' and bool(raw.get('validation'))
    return [record,authority,lineage,population,outcome],naive

def main():
    results=[];packets={}
    for c in protocol['cases']:
        p=fixture(c['id']);packets[c['id']]=p;actual,naive=evaluate(p)
        results.append({'id':c['id'],'scenario':c['scenario'],'expected':c['expected'],'actual':actual,'match':actual==c['expected'],'naive_positive':naive,'structured_positive':all(s in ('S','N') for s in actual)})
    (P/'packets.json').write_text(json.dumps(packets,indent=2)+'\n');(P/'results.json').write_text(json.dumps(results,indent=2)+'\n')
    for r in results: print(r['id'],''.join(r['actual']), 'MATCH' if r['match'] else 'MISMATCH', 'naive='+str(r['naive_positive']), 'structured='+str(r['structured_positive']))
    print('matched',sum(r['match'] for r in results),'/',len(results),'naive positives',sum(r['naive_positive'] for r in results),'structured positives',sum(r['structured_positive'] for r in results))
    if not all(r['match'] for r in results):sys.exit(1)
if __name__=='__main__': main()
