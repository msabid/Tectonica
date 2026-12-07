"""The validator must pass the committed data and catch broken data.
Run: python3 -m unittest discover -s tests/python -v
"""
import os, shutil, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def run(root, *args):
    return subprocess.run([sys.executable, os.path.join(root, 'tools', 'validate.py'), *args], cwd=root, capture_output=True, text=True)


class ValidateTest(unittest.TestCase):
    def setUp(self):
        # Work on a copy so the real files are never touched.
        self.tmp = tempfile.mkdtemp()
        for d in ('data', 'vendor', 'tools', 'js', 'css', 'plates', 'learn', 'today', 'earthquakes-today', 'volcanoes-erupting-now'):
            shutil.copytree(os.path.join(ROOT, d), os.path.join(self.tmp, d))
        for f in ('index.html', 'methodology.html', 'sitemap.xml'):
            shutil.copy(os.path.join(ROOT, f), self.tmp)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def test_committed_data_passes(self):
        r = run(self.tmp, '--against', 'none')
        self.assertEqual(r.returncode, 0, r.stdout)

    def test_out_of_date_catalogue_fails(self):
        p = os.path.join(self.tmp, 'data', 'erupting.json')
        with open(p, 'a') as f:
            f.write(' ')
        r = run(self.tmp, '--against', 'none')
        self.assertEqual(r.returncode, 1)
        self.assertIn('catalog', r.stdout)

    def test_missing_script_fails(self):
        os.remove(os.path.join(self.tmp, 'js', 'lib.js'))
        r = run(self.tmp, '--against', 'none')
        self.assertEqual(r.returncode, 1)
        self.assertIn('js/lib.js', r.stdout)

    def test_script_changed_without_new_fingerprint_fails(self):
        # an edited js/app.js whose link still carries the old ?v= would let browsers keep the old copy
        with open(os.path.join(self.tmp, 'js', 'app.js'), 'a') as f:
            f.write('\n// edited')
        r = run(self.tmp, '--against', 'none')
        self.assertEqual(r.returncode, 1)
        self.assertIn('stamp.py', r.stdout)

    def test_pages_out_of_date_with_data_fail(self):
        # a data change without rebuilding the reading pages would publish stale facts
        p = os.path.join(self.tmp, 'plates', 'pacific', 'index.html')
        with open(p, 'a') as f:
            f.write('<!-- edited -->')
        r = run(self.tmp, '--against', 'none')
        self.assertEqual(r.returncode, 1)
        self.assertIn('build_pages.js', r.stdout)

    def test_changed_vendor_file_fails(self):
        with open(os.path.join(self.tmp, 'vendor', 'd3-7.8.5.min.js'), 'a') as f:
            f.write('//tampered')
        r = run(self.tmp, '--against', 'none')
        self.assertEqual(r.returncode, 1)
        self.assertIn('SHA-256', r.stdout)

    def test_bad_quake_row_fails(self):
        p = os.path.join(self.tmp, 'data', 'quakes_month.json')
        with open(p) as f:
            s = f.read().replace('"q":[[', '"q":[[999,', 1)
        with open(p, 'w') as f:
            f.write(s)
        r = run(self.tmp, '--against', 'none')
        self.assertEqual(r.returncode, 1)
        self.assertIn('quakes_month', r.stdout)

    def test_missing_paleo_frame_fails(self):
        os.remove(os.path.join(self.tmp, 'data', 'paleo', 'b120.json'))
        r = run(self.tmp, '--against', 'none')
        self.assertEqual(r.returncode, 1)
        self.assertIn('b120', r.stdout)


if __name__ == '__main__':
    unittest.main()
