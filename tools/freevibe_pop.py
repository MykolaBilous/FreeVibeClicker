"""Build the original FreeVibe Pop display face. Run with Python and
fonttools==4.69.1, brotli==1.2.1 and skia-pathops==0.9.2.

The drawing grid is 1000 units per em, SVG coordinates, baseline at 710.
Caps start at 0, lowercase at 180. Round bowls overshoot both guides.
"""
from pathlib import Path

import pathops
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path


ROOT = Path(__file__).resolve().parents[1]
glyphs, metrics, cmap = {}, {}, {}


def stroke(d, weight=150):
    path = pathops.Path()
    parse_path(d, path.getPen())
    if weight:
        path.stroke(weight, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
        path.convertConicsToQuads(0.7)
    return pathops.simplify(path)


def spark(x, y, size=1):
    # The four soft points echo the stars on the level map.
    return stroke("M-27 -76 Q0 -110 27 -76 Q44 -46 76 -27 Q110 0 76 27 "
                  "Q44 46 27 76 Q0 110 -27 76 Q-44 46 -76 27 Q-110 0 -76 -27 "
                  "Q-44 -46 -27 -76Z", 0).transform(size, 0, 0, size, x, y)


def letter(chars, advance, *parts):
    # Merge strokes once, then lean the drawing slightly forward.
    outline = pathops.Path()
    for part in parts:
        outline.addPath(stroke(part) if isinstance(part, str) else part)
    pen = TTGlyphPen(None)
    if parts:
        outline = outline.transform(1, 0, -0.048, -1, 20, 710)
        pathops.simplify(outline, clockwise=True).draw(Cu2QuPen(pen, max_err=0.8))
    glyph = pen.glyph()
    glyph.recalcBounds(None)
    name = f"uni{ord(chars[0]):04X}" if chars else ".notdef"
    glyphs[name] = glyph
    metrics[name] = advance, glyph.xMin
    for char in chars:
        assert ord(char) not in cmap, char
        cmap[ord(char)] = name


letter("", 560, stroke("M96 60H464V650H96Z M96 60L464 650", 60))
letter(" \u00a0", 250)
letter("\u202f", 160)

# Shared capitals and Latin. Open counters and lighter crossbars keep
# short labels legible even when the studio is shown on a narrow screen.
letter("AА", 665, stroke("M91 633L290 110Q332 20 375 110L574 633", 158),
       stroke("M162 478H502", 134))
letter("BВ", 616, stroke("M119 632V78", 158),
       stroke("M123 73H317Q481 73 481 208Q481 345 316 345H126 "
              "M316 345Q516 345 516 485Q516 637 328 637H123", 142))
letter("CС", 628, stroke("M520 138C407 10 101 34 101 359C101 656 377 710 532 560", 151))
letter("D", 680, stroke("M119 632V78", 158),
       "M126 74H277C485 74 575 170 575 350C575 556 460 636 282 636H126")
letter("EЕ", 565, stroke("M467 73H117V637H474M120 346H407", 146))
letter("F", 550, stroke("M119 632V77", 158), stroke("M120 73H463M120 365H401", 146))
letter("G", 685, "M537 132C395 15 101 48 101 361C101 676 426 686 571 586V391H404")
letter("HН", 680, stroke("M119 78V632M561 78V632", 158), stroke("M120 346H560", 146))
letter("IІ", 240, stroke("M120 78V632", 158))
letter("J", 540, stroke("M423 78V438C423 676 197 686 92 555", 156))
letter("KК", 626, stroke("M119 78V632", 158), "M514 73L128 411M314 254L533 635")
letter("L", 520, stroke("M119 78V632", 158), "M120 635H434")
letter("MМ", 816, "M109 635L131 77L408 481L685 77L707 635")
letter("N", 684, "M116 635V75L568 635V75")
cap_o = stroke("M348 66C181 66 102 171 102 355C102 541 185 644 348 644"
               "C511 644 594 541 594 355C594 171 515 66 348 66Z", 154)
letter("OО", 696, cap_o)
cap_p = stroke("M120 74H311Q509 74 509 253Q509 431 311 431H124", 148)
letter("PР", 610, stroke("M119 78V632", 158), cap_p)
letter("Q", 698, cap_o, "M429 497L604 666")
letter("R", 623, stroke("M119 78V632", 158), cap_p, "M334 431L526 635")
letter("S", 587, stroke("M475 130C387 43 119 27 119 210C119 400 487 289 487 488"
                         "C487 682 200 673 100 569", 146))
letter("TТ", 588, stroke("M294 78V632", 158), "M87 75H501")
letter("U", 674, stroke("M115 78V396Q115 642 337 642Q559 642 559 396V78", 156))
letter("V", 650, stroke("M91 77L285 600Q325 689 365 600L559 77", 158))
letter("W", 888, "M95 75L270 637L444 206L618 637L793 75")
letter("XХ", 638, stroke("M111 77L527 633M524 77L108 633", 156))
letter("Y", 622, stroke("M96 77L311 380L526 77M311 380V632", 158))
letter("Z", 589, "M108 75H488L99 635H488")

# Ukrainian capitals. Keep the accents clear of the x-height and cap lines.
letter("Б", 605, "M470 75H117V635H308Q506 635 506 480Q506 325 308 325H120")
letter("Г", 513, "M117 635V75H431")
letter("Ґ", 518, "M117 635V75H431V-24")
letter("Д", 730, "M132 623Q210 523 219 75H539V626", stroke("M92 762V637H638V762", 146))
letter("Є", 623, "M513 131C388 7 102 54 102 359C102 662 398 699 524 565",
       stroke("M117 341H409", 136))
letter("Ж", 904, "M452 75V635M112 75L395 346L452 350L509 346L792 75"
       "M315 287L99 635M589 287L805 635")
letter("З", 573, stroke("M108 127C215 35 453 40 453 210Q453 346 264 346H229"
                        "M264 346Q473 346 473 489C473 679 198 676 93 567", 147))
cap_y = "M116 75V635L568 75V635"
letter("И", 684, cap_y)
letter("Ї", 376, stroke("M188 78V632", 158), spark(84, -119, .78), spark(292, -119, .78))
letter("Й", 684, cap_y, stroke("M213 -129Q342 1 471 -129", 104))
letter("Л", 655, stroke("M90 633L282 112Q327 13 373 112L565 633", 158))
letter("П", 676, "M117 635V75H559V635")
letter("У", 620, "M96 75L308 464M534 75L324 491Q248 663 127 634")
letter("Ф", 824, "M412 62V648", stroke("M412 121Q99 121 99 355Q99 589 412 589"
                                    "Q725 589 725 355Q725 121 412 121Z", 142))
letter("Ц", 709, "M117 75V635H611V760M534 75V635")
letter("Ч", 642, "M112 75V238Q112 484 522 356M525 75V635")
letter("Ш", 912, "M117 75V635H795V75M456 75V630")
letter("Щ", 969, "M117 75V635H870V762M456 75V630M795 75V630")
letter("Ь", 603, "M117 75V635H294Q504 635 504 462Q504 289 294 289H117")
letter("Ю", 919, "M117 75V635M117 347H331", cap_o.transform(.95, 0, 0, 1, 256, 0))
letter("Я", 626, "M509 635V75H310Q115 75 115 248Q115 417 310 417H509M302 417L98 635")

# Lowercase. The single-storey a, g, and the bowls of the ascenders
# share a shoulder, while the o has a more generous counter.
bowl = stroke("M271 243C161 243 98 319 98 446C98 574 161 647 271 647"
              "C381 647 445 571 445 445C445 318 381 243 271 243Z", 141)
round_o = stroke("M281 243Q97 243 97 445Q97 647 281 647Q465 647 465 445Q465 243 281 243Z", 143)
right_bowl = bowl.transform(-1, 0, 0, 1, 561, 0)
right_bowl.reverse()  # Restore winding after mirroring, before merging with the stem.
letter("aа", 561, bowl, "M446 255V635")
letter("b", 561, right_bowl, "M115 39V635")
letter("cс", 502, stroke("M402 299C299 191 97 237 97 447C97 655 299 697 407 588", 143))
letter("d", 561, bowl, "M446 39V635")
letter("eе", 541, stroke("M114 432H445C458 314 388 238 278 238C164 238 93 312 93 446"
                          "C93 665 298 682 410 614", 132))
letter("f", 367, "M144 635V211Q144 60 283 81", stroke("M75 280H264", 137))
letter("g", 563, bowl, "M446 255V628", stroke("M446 616C446 845 282 901 148 816", 141))
arch = stroke("M117 417C124 199 442 172 442 394V636", 148)
letter("h", 557, "M115 39V635", arch)
letter("iі", 232, "M116 255V635", spark(116, 48))
letter("j", 252, "M137 255V685Q137 840 46 840", spark(137, 48))
letter("k", 517, "M115 39V635", stroke("M401 253L122 484M262 373L422 638", 145))
letter("l", 236, "M118 39V635")
letter("m", 813, "M115 255V635", stroke("M117 413C124 201 406 179 406 393V638"
       "M406 413C410 201 698 179 698 393V638", 145))
letter("n", 557, "M115 255V635", arch)
letter("oо", 562, round_o)
letter("pр", 561, right_bowl, "M115 255V838")
letter("q", 561, bowl, "M446 255V838")
letter("r", 394, "M115 255V635M117 447Q127 253 314 253")
letter("s", 473, stroke("M366 280C293 218 104 222 104 339C104 465 377 400 377 540"
                         "C377 669 188 677 94 608", 133))
letter("t", 377, stroke("M150 139V510Q150 672 290 632", 146), stroke("M75 267H278", 137))
letter("u", 557, "M442 255V635", arch.transform(-1, 0, 0, -1, 557, 890))
letter("v", 528, "M86 255L235 610Q264 671 293 610L442 255")
letter("w", 741, stroke("M89 252L211 638L371 340L530 638L652 252", 144))
letter("xх", 524, stroke("M103 254L421 636M421 254L103 636", 148))
letter("yу", 535, stroke("M89 254L267 631M449 254L254 700Q189 854 97 837", 148))
letter("z", 493, stroke("M106 251H394L96 639H399", 142))

letter("б", 568, round_o.transform(1, 0, 0, .92, 5, 54),
       stroke("M103 473C64 48 263 141 427 53", 139))
letter("в", 518, stroke("M109 247V643H292Q425 643 425 536Q425 436 282 436H112"
                        "M110 247H278Q397 247 397 342Q397 436 274 436", 131))
letter("г", 419, "M115 635V255H338")
letter("ґ", 422, "M115 635V255H338V169")
letter("д", 623, stroke("M130 626Q192 529 202 251H452V635M87 746V639H536V746", 142))
letter("є", 506, stroke("M402 291C299 194 96 237 96 446C96 655 299 694 408 593", 138),
       stroke("M114 441H304", 117))
letter("ж", 762, stroke("M381 252V638M105 252L326 439H436L657 252"
                        "M253 383L89 638M509 383L673 638", 143))
letter("з", 472, stroke("M104 278C192 221 364 221 364 341Q364 438 223 438H201"
                        "M223 438Q377 438 377 535C377 679 180 665 89 603", 133))
small_y = stroke("M113 253V637L448 253V637", 146)
letter("и", 561, small_y)
letter("ї", 344, "M172 255V635", spark(73, 60, .76), spark(271, 60, .76))
letter("й", 561, small_y, stroke("M168 18Q281 138 394 18", 101))
letter("к", 517, "M115 255V635", stroke("M405 252L208 445H116M249 408L423 638", 145))
letter("л", 542, "M87 635L235 283Q271 210 307 283L455 635")
letter("м", 680, stroke("M107 638L135 252L340 538L545 252L573 638", 144))
letter("н", 559, "M115 255V635M444 255V635", stroke("M115 438H444", 138))
letter("п", 555, "M115 635V255H440V635")
letter("т", 483, "M242 255V635", stroke("M81 251H402", 142))
letter("ф", 775, "M388 66V823", stroke("M388 253Q97 253 97 445Q97 637 388 637"
                                    "Q678 637 678 445Q678 253 388 253Z", 137))
letter("ц", 605, "M115 255V635H510V744M435 255V635")
letter("ч", 536, "M108 255V336Q108 517 421 431M421 255V635")
letter("ш", 805, stroke("M113 253V637H692V253M403 253V629", 146))
letter("щ", 857, stroke("M113 253V637H765V745M403 253V629M692 253V629", 146))
letter("ь", 515, "M115 255V634", stroke("M115 643H276Q423 643 423 522Q423 399 276 399H115", 135))
letter("ю", 769, "M115 255V635M115 440H290", round_o.transform(.97, 0, 0, 1, 224, 0))
letter("я", 523, stroke("M412 639V251H261Q106 251 106 384Q106 507 261 507H412"
                        "M242 497L98 639", 141))

# Tabular figures. The foot and flag distinguish one from both I and l.
letter("0", 593, "M297 66C146 66 103 176 103 355C103 534 146 644 297 644"
       "C448 644 490 534 490 355C490 176 448 66 297 66Z")
letter("1", 593, "M134 218L327 75V626", stroke("M144 640H476", 140))
letter("2", 593, "M111 195C189 -4 492 38 473 230C453 409 106 451 106 635H484")
letter("3", 593, stroke("M129 74H459L265 317C403 273 487 357 487 472"
                        "C487 659 244 699 110 576", 147))
letter("4", 593, stroke("M321 74L95 464H506M397 258V638", 144))
letter("5", 593, stroke("M456 73H162L132 337C299 259 484 280 484 468"
                        "C484 651 264 700 112 579", 146))
six = stroke("M410 75C257 26 104 180 104 423C104 564 165 647 299 647"
             "C418 647 489 570 489 464C489 279 247 227 112 395", 144)
letter("6", 593, six)
letter("7", 593, "M107 75H482Q303 342 228 635")
letter("8", 593, stroke("M297 341Q124 341 124 203Q124 61 297 61Q469 61 469 203Q469 341 297 341Z"
                        "M297 341Q101 341 101 492Q101 649 297 649Q492 649 492 492Q492 341 297 341Z", 138))
letter("9", 593, six.transform(-1, 0, 0, -1, 593, 710))

# Punctuation, including the three common Ukrainian apostrophes.
dot = spark(122, 630, .94)
letter(".", 244, dot)
letter("…", 738, dot, spark(369, 630, .94), spark(616, 630, .94))
letter("·", 266, spark(133, 391, .86))
letter(":", 244, dot, spark(122, 266, .94))
letter("!", 260, "M130 76V387", spark(130, 623, 1.04))
letter("?", 510, stroke("M96 164C140 38 412 17 412 194C412 324 249 307 249 418", 136),
       spark(249, 630, .98))
letter(",", 251, stroke("M142 619L87 762", 133))
letter(";", 251, stroke("M142 619L87 762", 133), spark(133, 266, .94))
letter("'’ʼ", 233, stroke("M143 58Q146 125 90 187", 132))
letter("‘", 233, stroke("M143 58Q87 120 90 187", 132))
letter('"”', 435, stroke("M143 58Q146 125 90 187M345 58Q348 125 292 187", 132))
letter("“", 435, stroke("M143 58Q87 120 90 187M345 58Q289 120 292 187", 132))
letter("„", 435, stroke("M143 612L90 741M345 612L292 741", 132))
letter("«", 535, stroke("M211 259L84 415L211 571M448 259L321 415L448 571", 117))
letter("»", 535, stroke("M87 259L214 415L87 571M324 259L451 415L324 571", 117))
letter("(", 346, stroke("M239 11Q-10 355 239 740", 131))
letter(")", 346, stroke("M107 11Q356 355 107 740", 131))
letter("-‑", 409, stroke("M100 410H309", 125))
letter("–−", 617, stroke("M100 410H517", 125))
letter("—", 904, stroke("M100 410H804", 125))
letter("+", 603, stroke("M98 389H505M301 186V592", 128))
letter("×", 544, stroke("M119 236L425 542M425 236L119 542", 128))
letter("=", 602, stroke("M100 279H502M100 493H502", 112))
letter("/", 448, stroke("M367 19L81 748", 121))
letter("#", 660, stroke("M233 89L151 621M509 89L427 621M107 247H590M70 463H553", 117))
letter("№", 1074, "M116 635V75L560 635V75",
       stroke("M857 55Q724 55 724 221Q724 387 857 387Q990 387 990 221Q990 55 857 55Z"
              "M735 548H979", 111))
letter("%", 809, stroke("M610 61L199 649", 110),
       stroke("M177 46Q63 46 63 183Q63 320 177 320Q291 320 291 183Q291 46 177 46Z"
              "M632 390Q518 390 518 527Q518 664 632 664Q746 664 746 527Q746 390 632 390Z", 100))
letter("✦", 778, spark(389, 350, 3.6))


def kerning():
    # Paired shapes from both alphabets share the same glyph IDs.
    pairs = [
        ("AЛ", "TVWY", -59), ("AЛ", "COQЄФУ", -25), ("AЛ", "vwу", -34),
        ("FVWYГҐT", "AЛД", -63), ("FVWYГҐT", "aeocdqєзя", -42),
        ("ГҐT", "принвмт", -22), ("KXЖ", "COQФ", -26),
        ("KXЖ", "aeocdєу", -23), ("L", "TVWY", -62),
        ("P", "AЛ", -51), ("P", "aeocdє", -20), ("У", "aeocdєяз", -34),
        ("У", "AДЛ", -53), ("vwу", "aocedє", -13),
        ("oace", "vwу", -12), ("гт", "лд", -37), ("кж", "аосеєу", -19),
        ("ї", "ї", 35), ("ry", "ftv", 23), ("qj", "j", 32),
    ]
    def group(chars):
        return "[" + " ".join(cmap[ord(c)] for c in chars) + "]"
    rules = [f"pos {group(left)} {group(right)} {adjust};" for left, right, adjust in pairs]
    return ("languagesystem DFLT dflt; languagesystem latn dflt; languagesystem cyrl dflt;"
            "feature kern { " + " ".join(rules) + " } kern;")


def build():
    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap(cmap)
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics(metrics)
    builder.setupHorizontalHeader(ascent=920, descent=-220, lineGap=0)
    builder.setupNameTable({
        "familyName": "FreeVibe Pop", "styleName": "ExtraBold",
        "fullName": "FreeVibe Pop ExtraBold", "psName": "FreeVibePop-ExtraBold",
        "uniqueFontIdentifier": "FreeVibe Pop ExtraBold 1.000", "version": "Version 1.000",
    })
    builder.setupOS2(usWeightClass=800, fsType=0, sTypoAscender=920, sTypoDescender=-220,
                     usWinAscent=920, usWinDescent=220, sxHeight=530, sCapHeight=710)
    builder.setupPost()
    addOpenTypeFeaturesFromString(builder.font, kerning())
    # Fixed design date (2026-12-22 in OpenType seconds) for reproducible builds.
    builder.font.recalcTimestamp = False
    builder.font["head"].created = builder.font["head"].modified = 3880742400
    (ROOT / "build").mkdir(exist_ok=True)
    builder.save(ROOT / "build/FreeVibePop-ExtraBold.ttf")
    builder.font.flavor = "woff2"
    builder.save(ROOT / "app/src/main/assets/freevibe-pop.woff2")


if __name__ == "__main__":
    build()
