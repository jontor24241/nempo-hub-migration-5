import importlib.util
import tempfile
import unittest
from pathlib import Path
from PIL import Image

spec = importlib.util.spec_from_file_location('webp_images', Path(__file__).with_name('webp-images.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class WebpImagesTest(unittest.TestCase):
    def test_converts_photos_and_preserves_old_links(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            Image.new('RGB', (2000, 1500), 'red').save(root / 'service.jpg', quality=98)
            (root / 'app.js').write_text('const photo="/ggs-hair-studio/service.jpg";')
            report = module.convert_site(root)
            with Image.open(root / 'service.webp') as image:
                self.assertEqual(image.format, 'WEBP')
                self.assertEqual(image.size, (1400, 1050))
            self.assertTrue((root / 'service.jpg').exists())
            self.assertLess(report['afterBytes'], report['beforeBytes'])
            self.assertEqual(report['mapping'], {'service.jpg': 'service.webp'})
            self.assertIn('service.webp', (root / 'app.js').read_text())


if __name__ == '__main__':
    unittest.main()