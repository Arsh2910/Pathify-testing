"""Run with fonttools and brotli after adding Material Symbols to the UI."""
from pathlib import Path
import re
from fontTools.ttLib import TTFont
from fontTools import subset

root = Path(__file__).resolve().parents[1]
words = set()
for file in (root/'src').rglob('*.ts*'):
    words.update(re.findall(r'[a-z0-9_]+', file.read_text(encoding='utf8')))
font = TTFont(root/'node_modules/material-symbols/material-symbols-outlined.woff2')
chars = {glyph:chr(cp) for cp,glyph in font.getBestCmap().items() if cp<128}
keep = set()
for lookup in font['GSUB'].table.LookupList.Lookup:
    for table in lookup.SubTable:
        table = getattr(table, 'ExtSubTable', table)
        if not hasattr(table,'ligatures'):
            continue
        for first, ligatures in list(table.ligatures.items()):
            selected = []
            for lig in ligatures:
                word = ''.join(chars.get(g,'?') for g in [first]+lig.Component)
                if word in words:
                    selected.append(lig)
                    keep.add(word)
            if selected:
                table.ligatures[first] = selected
            else:
                del table.ligatures[first]
assert {'search','account_circle','timer','close','dark_mode'} <= keep
sub = subset.Subsetter()
sub.populate(unicodes=range(32,127))
sub.subset(font)
font.save(root/'src/assets/icons.woff2')
print(len(keep), 'icons retained')
