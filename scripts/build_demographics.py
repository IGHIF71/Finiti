"""Build finiti's state-level aggregate demographic data (stdlib only).

Usage: python scripts/build_demographics.py [output JSON]
Downloads public 2024 ACS B12002 and CC0 Wikimedia tabular religion data.
No individual records are downloaded or retained.
"""
import csv, io, json, re, sys, urllib.request
from pathlib import Path
from urllib.parse import quote

ACS = "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/1YRData/acsdt1y2024-b12002.dat"
LABELS = "https://api.census.gov/data/2024/acs/acs1/groups/B12002.json"
REL_PAGE = "https://commons.wikimedia.org/wiki/" + quote("Data:United States/Religion/2023-24 Religious Landscape Study affiliation by state.tab", safe=":/")
REL_RAW = REL_PAGE + "?action=raw&oldid=1316701349"
AGE = ["18–24", "25–34", "35–44", "45–54", "55–64", "65+"]
SEX = ["male", "female"]
STATUS = ["never", "married", "separated", "widowed", "divorced"]
NATIONAL_RELIGION = {"jewish": 1.7, "muslim": 1.2, "buddhist": 1.1, "hindu": 0.9, "atheist": 5, "agnostic": 6}
def download(url):
    req = urllib.request.Request(url, headers={"User-Agent":"finiti-demographic-explorer/1.0 (public aggregate data)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()
def build(acs, labels, religion):
    assert religion["license"] == "CC0-1.0"
    rel = {row[0]: row for row in religion["data"]}
    assert len(rel) == 52 and "00" in rel
    mapping = {}
    for var, meta in labels["variables"].items():
        if not re.fullmatch(r"B12002_\d{3}E",var):
            continue
        parts = meta["label"].split("!!")
        if len(parts) < 5 or not re.search(r"\d",parts[-1]):
            continue
        age = int(re.search(r"\d+",parts[-1]).group())
        if age < 18: continue
        band = 0 if age < 25 else 1 if age < 35 else 2 if age < 45 else 3 if age < 55 else 4 if age < 65 else 5
        sex = parts[2].rstrip(":").lower()
        if sex not in SEX: continue
        marital = parts[3].rstrip(":")
        status = {"Never married":"never","Widowed":"widowed","Divorced":"divorced"}.get(marital)
        if marital == "Now married":
            status = "separated" if "Separated:" in parts else "married"
        assert status in STATUS, parts
        mapping["B12002_E"+var[7:10]] = (SEX.index(sex),STATUS.index(status),band)
    assert len(mapping) == 156, len(mapping) # 2 sexes x 6 detailed statuses x 13 adult age cells
    output = {}
    for row in csv.DictReader(io.StringIO(acs.decode("utf-8-sig")),delimiter="|"):
        geo = row["GEO_ID"]
        code = "00" if geo == "0100000US" else geo[-2:] if re.fullmatch(r"0400000US\d{2}",geo) else None
        if code not in rel: continue
        counts = [[[0]*len(AGE) for _ in STATUS] for _ in SEX]
        for col,(s,m,a) in mapping.items():
            n = int(row[col]); assert n >= 0, (code,col,n)
            counts[s][m][a] += n
        # Verify individual cells reconcile to the official 15+ total minus 15–17 cells.
        minor = 0
        for var, meta in labels["variables"].items():
            if re.fullmatch(r"B12002_\d{3}E",var) and meta["label"].endswith("15 to 17 years"):
                minor += int(row["B12002_E"+var[7:10]])
        total = sum(sum(sum(x) for x in s) for s in counts)
        assert total == int(row["B12002_E001"])-minor, (code,total,minor)
        _,name,sample,aff,cath,evang,mainblack,outside,otherchrist,unaff,noanswer = rel[code]
        other = round(outside-unaff,1)
        christian = round(cath+evang+mainblack+otherchrist,1)
        assert 0 <= other <= 100
        shares = {"christian":christian,"catholic":cath,"evangelical":evang,"mainblack":mainblack,"otherchristian":otherchrist,"unaffiliated":unaff,"otherfaith":other}
        if code == "00": shares.update(NATIONAL_RELIGION)
        output[code] = {"name":name,"counts":counts,"religion":shares,"religionSample":sample}
    assert set(output) == set(rel), (set(rel)-set(output))
    return {"acsYear":2024,"religionYear":"2023–24","ageBands":AGE,"sex":SEX,"status":STATUS,"areas":output}
if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv)>1 else "data/demographics.json")
    data = build(download(ACS), json.loads(download(LABELS)), json.loads(download(REL_RAW)))
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    print(f"Wrote {len(data['areas'])} areas to {out}")
