import cv2, sys, glob
d = sys.argv[1]
det = cv2.QRCodeDetector()
ok = 0; files = sorted(glob.glob(d + '/c*.pgm'))
for f in files:
    img = cv2.imread(f, cv2.IMREAD_GRAYSCALE)
    val, pts, _ = det.detectAndDecode(img)
    want = open(f[:-4] + '.txt').read()
    good = val == want
    ok += good
    print(f, 'OK' if good else 'FAIL', repr(val[:30]))
print(ok, '/', len(files))
