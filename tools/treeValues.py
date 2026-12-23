"""隔離した戦闘でツリーの発動回数、実ダメージ、時間と取得順を検証。"""
from festivalCheck import setup, serve, sync_playwright
from soloField import launch

def check(p):
    report=p.evaluate("""async()=> (await import('/tools/treeValues.mjs')).measure(window.test)""")
    print(report)
    assert not report['errors'], report['errors']

if __name__=='__main__':
    srv=serve()
    with sync_playwright() as pw:
        b=launch(pw,False)
        p=b.new_page(viewport=dict(width=390,height=844))
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        setup(p,srv.server_port)
        check(p)
        assert not errors,errors
        b.close()
    srv.shutdown()
