set -e
cd /tmp/mg2 && cat a_helpers.js b_core.js c_views.js d_section.js e_add.js f_patrika.js g_fax_readers.js i_tod.js h_main.js > manage2.js
cd /tmp/repo && git checkout -q 396932a -- preview/app.js preview/index.html
python3 - <<'P'
import sys;sys.argv=['x','/tmp/repo']
src=open('/tmp/sv/patch/make_preview.py').read()
head=src[:src.index('# ---------- app.js')]
exec(head+open('/tmp/sv/patch/r40.py').read());exec(open('/tmp/sv/patch/r42.py').read());exec(open('/tmp/sv/patch/r43.py').read());exec(open('/tmp/sv/patch/r44.py').read());exec(open('/tmp/sv/patch/r45.py').read());exec(open('/tmp/sv/patch/r46.py').read());exec(open('/tmp/sv/patch/r47.py').read());exec(open("/tmp/sv/patch/r48.py").read());exec(open("/tmp/sv/patch/r49.py").read());exec(open("/tmp/sv/patch/r50.py").read());exec(open("/tmp/sv/patch/r51.py").read());exec(open("/tmp/sv/patch/r52.py").read());exec(open("/tmp/sv/patch/r53.py").read());exec(open("/tmp/sv/patch/r54.py").read());exec(open("/tmp/sv/patch/r56.py").read());exec(open("/tmp/sv/patch/r57.py").read())
P
cd /tmp/repo/preview && node -e "new Function(require('fs').readFileSync('app.js','utf8'))"
cp index.html /tmp/gtest/ && sed "s/ADMIN_HS=\[ADMIN_H,/ADMIN_HS=['c8cd3c6427301eaf6665bccacd65ddb614527acc843a15463e3faba57124c351',/" app.js > /tmp/gtest/app.js
echo rebuilt
