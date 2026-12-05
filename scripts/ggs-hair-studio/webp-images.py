"""Convert built GGS photos and rewrite their references, retaining old URL aliases."""
import json
import re
import sys
from pathlib import Path
from PIL import Image, ImageOps


def convert_site(directory):
    directory = Path(directory)
    mapping = {}
    prior_file = directory / 'webp-images.json'
    prior = json.loads(prior_file.read_text()) if prior_file.exists() else {}
    before = after = 0
    count = 0
    for source in sorted(directory.rglob('*')):
        if source.suffix.lower() not in {'.jpg', '.jpeg', '.webp', '.png'}:
            continue
        # PNG tab/touch/print icons stay PNG for older device compatibility.
        if source.suffix.lower() == '.png':
            continue
        if source.suffix.lower() == '.webp' and any(source.with_suffix(ext).exists() for ext in ['.jpg', '.jpeg']):
            continue
        original_size = source.stat().st_size
        with Image.open(source) as original:
            image = ImageOps.exif_transpose(original)
            limit = 160 if 'menu-icons' in source.parts else 720 if 'team' in source.parts else 1400
            image.thumbnail((limit, limit), Image.Resampling.LANCZOS)
            image = image.convert('RGBA' if 'A' in image.getbands() else 'RGB')
            target = source.with_suffix('.webp')
            temp = target.with_suffix('.webp.tmp')
            if source.relative_to(directory).as_posix() not in prior.get('mapping', {}):
                image.save(temp, format='WEBP', quality=76, method=6)
        if temp.exists() and (source != target or temp.stat().st_size < original_size):
            temp.replace(target)
        elif temp.exists():
            temp.unlink()
        before += original_size
        after += target.stat().st_size
        count += 1
        if source != target:
            old = source.relative_to(directory).as_posix()
            mapping[old] = target.relative_to(directory).as_posix()
            # Keep JPEG aliases for existing saved links, but shrink those too.
            with Image.open(source) as original:
                image = ImageOps.exif_transpose(original).convert('RGB')
                image.thumbnail((limit, limit), Image.Resampling.LANCZOS)
                image.save(source, format='JPEG', quality=76, optimize=True)
        else:
            # Older Safari cannot decode WebP. Preserve alpha in its PNG fallback.
            with Image.open(source) as original:
                original.save(source.with_suffix('.png'), format='PNG', optimize=True)
    fallbacks = {new: old for old, new in mapping.items()}
    for source in directory.rglob('*.webp'):
        rel = source.relative_to(directory).as_posix()
        if rel not in fallbacks and source.with_suffix('.png').exists():
            fallbacks[rel] = source.with_suffix('.png').relative_to(directory).as_posix()
    for file in directory.rglob('*'):
        if file.suffix not in {'.js', '.css', '.html', '.json'}:
            continue
        text = file.read_text()
        text = re.sub(r'/\*GGS_WEBP_FALLBACK_START\*/.*?/\*GGS_WEBP_FALLBACK_END\*/', '', text, flags=re.S)
        for old, new in mapping.items():
            text = text.replace(old, new)
        if file.suffix == '.js':
            # Home Service chooses its service photo by name at runtime.
            text = re.sub(r'("/ggs-hair-studio/"\.concat\([^,]+,)"\.jpg"', r'\1".webp"', text)
            table = json.dumps(fallbacks, separators=(',', ':'))
            text = '/*GGS_WEBP_FALLBACK_START*/(function(){var m=' + table + ';document.addEventListener("error",function(e){var i=e.target;if(!i||i.tagName!=="IMG"||i.getAttribute("data-ggs-image-fallback"))return;var p=i.getAttribute("src")||"",k=p.split("/ggs-hair-studio/").pop().split("?")[0];if(m[k]){i.setAttribute("data-ggs-image-fallback","1");i.src="/ggs-hair-studio/"+m[k]}},true)})();/*GGS_WEBP_FALLBACK_END*/\n' + text
        file.write_text(text)
    report = {'images': count, 'beforeBytes': before, 'afterBytes': after, 'mapping': mapping}
    (directory / 'webp-images.json').write_text(json.dumps(report, indent=2) + '\n')
    print(f'GGS WebP: {count} images, {before // 1024} KB -> {after // 1024} KB')
    return report


if __name__ == '__main__':
    convert_site(sys.argv[1])