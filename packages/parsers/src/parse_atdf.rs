use std::borrow::Cow;
use std::collections::HashMap;
use crate::types::*;
use crate::error::{ParseError, ParseResult};

// ── ATDF field orders ─────────────────────────────────────────────────────────
// Taken from the ATDF specification (Teradyne, V5.00.00_flx), each checked
// against the spec's own sample record.
// ATDF has its OWN field order per record; it is NOT the STDF binary order
// (MIR, WRR and WCR all differ). Never derive a layout here from the STDF table.

// Spec sample: MIR:A3002B|80386|80386HOT|akbar|J971|8:14:59 23-JUL-1992|
//              8:23:02 23-JUL-1992|Sandy|P|1|2B|HOT|N|3.1.2|IG900|2.4|||300|100|…
const MIR: &[&str] = &[
    "LOT_ID","PART_TYP","JOB_NAM","NODE_NAM","TSTR_TYP","SETUP_T","START_T",
    "OPER_NAM","MODE_COD","STAT_NUM","SBLOT_ID","TEST_COD","RTST_COD","JOB_REV",
    "EXEC_TYP","EXEC_VER","PROT_COD","CMOD_COD","BURN_TIM","TST_TEMP","USER_TXT",
    "AUX_FILE","PKG_TYP","FAMLY_ID","DATE_COD","FACIL_ID","FLOOR_ID","PROC_ID",
    "OPER_FRQ","SPEC_NAM","SPEC_VER","FLOW_ID","SETUP_ID","DSGN_REV","ENG_ID",
    "ROM_COD","SERL_NUM","SUPR_NAM",
];
const WIR: &[&str] = &["HEAD_NUM","START_T","SITE_GRP","WAFER_ID"];
// Unlike STDF, ATDF puts WAFER_ID fourth. RTST_CNT sits between SITE_GRP and
// ABRT_CNT — without it every later field, GOOD_CNT included, reads one slot early.
const WRR: &[&str] = &[
    "HEAD_NUM","FINISH_T","PART_CNT","WAFER_ID","SITE_GRP","RTST_CNT",
    "ABRT_CNT","GOOD_CNT","FUNC_CNT","FABWF_ID","FRAME_ID","MASK_ID",
    "USR_DESC","EXC_DESC",
];
// SDR: site description, per the spec (table 2-13; sample `SDR:2|4|5,6,7,8|Delta Flex|D511||B101|17`). HEAD_NUM, SITE_GRP, then the
// site numbers as ONE comma-separated array field, then each equipment's type and ID. There is no SITE_CNT in ATDF.
const SDR: &[&str] = &[
    "HEAD_NUM","SITE_GRP","SITE_NUM","HAND_TYP","HAND_ID","CARD_TYP","CARD_ID","LOAD_TYP","LOAD_ID",
    "DIB_TYP","DIB_ID","CABL_TYP","CABL_ID","CONT_TYP","CONT_ID","LASR_TYP","LASR_ID","EXTR_TYP","EXTR_ID",
];
// Spec sample: WCR:D|R|D|5|.3|.25|1|23|19 — the orientation fields come first,
// and there is no HEAD_NUM/SITE_GRP (STDF's WCR has none either).
const WCR: &[&str] = &[
    "WF_FLAT","POS_X","POS_Y","WAFR_SIZ","DIE_HT","DIE_WID","WF_UNITS",
    "CENTER_X","CENTER_Y",
];
// Same caveat as WCR above — assumed to match STDF's binary HBR/SBR field
// order (HEAD_NUM, SITE_NUM, BIN_NUM, BIN_CNT, BIN_PF, BIN_NAM), not
// independently verified against a real ATDF file.
const HBR: &[&str] = &["HEAD_NUM","SITE_NUM","HBIN_NUM","HBIN_CNT","HBIN_PF","HBIN_NAM"];
const SBR: &[&str] = &["HEAD_NUM","SITE_NUM","SBIN_NUM","SBIN_CNT","SBIN_PF","SBIN_NAM"];
// PTR, FTR, PIR, PRR and TSR are read positionally (the *_… index constants
// below). ATDF PTR field order: TEST_NUM, HEAD_NUM, SITE_NUM, RESULT, PASS_FAIL,
// ALARM_FLAGS, TEST_TXT, ALARM_ID, LIMIT_COMPARE, UNITS, LO_LIMIT, HI_LIMIT,
// C_RESFMT, C_LLMFMT, C_HLMFMT, LO_SPEC, HI_SPEC, RES_SCAL, LLM_SCAL, HLM_SCAL.

fn field_map<'a>(names: &[&'static str], values: &'a [&'a str]) -> HashMap<&'static str, &'a str> {
    names.iter().enumerate()
        .map(|(i, &name)| (name, *values.get(i).unwrap_or(&"")))
        .collect()
}

fn get<'a>(m: &HashMap<&str, &'a str>, key: &str) -> &'a str {
    m.get(key).copied().unwrap_or("").trim()
}

/// Positional field access for the hot record types (PTR/FTR/PIR/PRR), which make
/// up ~99% of records. Avoids building a `HashMap<&str,&str>` per record (and the
/// per-field hashmap lookups) — the field order is fixed by the spec, so we read
/// by index directly. Cold records (MIR/WIR/WRR, a handful per file) keep
/// `field_map`.
#[inline]
fn at<'a>(fields: &[&'a str], i: usize) -> &'a str {
    fields.get(i).copied().unwrap_or("").trim()
}

// PTR field indices.
const PTR_TEST_NUM: usize = 0;
const PTR_HEAD_NUM: usize = 1;
const PTR_SITE_NUM: usize = 2;
const PTR_RESULT: usize = 3;
const PTR_PASS_FAIL: usize = 4;
const PTR_ALARM_FLAGS: usize = 5;
const PTR_TEST_TXT: usize = 6;
const PTR_LIMIT_COMPARE: usize = 8;
const PTR_UNITS: usize = 9;
const PTR_LO_LIMIT: usize = 10;
const PTR_HI_LIMIT: usize = 11;
const PTR_LO_SPEC: usize = 15;
const PTR_HI_SPEC: usize = 16;
// FTR field indices.
const FTR_TEST_NUM: usize = 0;
const FTR_HEAD_NUM: usize = 1;
const FTR_SITE_NUM: usize = 2;
const FTR_PASS_FAIL: usize = 3;
const FTR_ALARM_FLAGS: usize = 4;
// FTR TEST_TXT is field 21 (spec sample `FTR:27|2|1|P||CHECKERBOARD|A1|…|DRV|Check Driver|…`).
const FTR_TEST_TXT: usize = 20;
// TSR: HEAD_NUM, SITE_NUM, TEST_NUM, TEST_NAM, … (spec sample `TSR:2|2|600|Leakage|P|…`).
const TSR_TEST_NUM: usize = 2;
const TSR_TEST_NAM: usize = 3;
// PIR field indices (see `PIR` array).
const PIR_HEAD_NUM: usize = 0;
const PIR_SITE_NUM: usize = 1;
// PRR field indices (see `PRR` array).
const PRR_HEAD_NUM: usize = 0;
const PRR_SITE_NUM: usize = 1;
const PRR_PART_ID: usize = 2;
const PRR_RETEST_CODE: usize = 9;
const PRR_ABORT_CODE: usize = 10;
const PRR_HARD_BIN: usize = 5;
const PRR_SOFT_BIN: usize = 6;
const PRR_X_COORD: usize = 7;
const PRR_Y_COORD: usize = 8;

/// Pack (head, site) into a single u32 key — replaces the `format!("{},{}")`
/// string key (one heap alloc per record) for the pending PIR→PRR maps.
#[inline]
fn site_key(head: &str, site: &str) -> u32 {
    let h: u32 = head.parse().unwrap_or(1);
    let s: u32 = site.parse().unwrap_or(1);
    (h << 16) | (s & 0xFFFF)
}

/// A HEAD_NUM field (U*1); a blank or unreadable one is head 1, the spec's
/// value for a tester that does not identify its head.
fn atdf_head(field: &str) -> u8 {
    field.trim().parse().unwrap_or(1)
}

/// An ATDF SDR: its head, site group (255 when blank, STDF's "not specified"), site numbers and the equipment it names.
fn atdf_sdr(f: &HashMap<&str, &str>) -> (u8, u8, Vec<u32>, Vec<MetaField>) {
    let head = atdf_head(get(f, "HEAD_NUM"));
    let grp = get(f, "SITE_GRP").parse().unwrap_or(255);
    let sites = get(f, "SITE_NUM").split(',').filter_map(|s| s.trim().parse().ok()).collect();
    let mut fields = Vec::new();
    // SDR's fields after the site array are the equipment pairs, in the order SDR_EQUIPMENT lists them.
    for ((typ, id), names) in SDR_EQUIPMENT.iter().zip(SDR[3..].chunks(2)) {
        push_field(&mut fields, typ, nonempty(get(f, names[0])));
        push_field(&mut fields, id, nonempty(get(f, names[1])));
    }
    (head, grp, sites, fields)
}

/// ATDF PTR/MPR/FTR Pass/Fail Flag: `P` passed, `A` passed alternate limits,
/// `F` failed; blank or anything else is no verdict.
fn atdf_verdict(flag: &str) -> Option<bool> {
    match flag.trim() {
        f if f.eq_ignore_ascii_case("P") || f.eq_ignore_ascii_case("A") => Some(true),
        f if f.eq_ignore_ascii_case("F") => Some(false),
        _ => None,
    }
}

/// ATDF record decoding for `TestDefBuilder`, which holds the naming and
/// limits rule shared with the STDF parser. Used by the full parse and the
/// first-pass scan alike.
/// A record's test number as the key its definition and values share: the
/// number itself, so `0012` and `12` are one test. `None` for text that is not
/// a u32 (`SpecCheck::test_number` counts those in a full parse).
fn test_key(raw: &str) -> Option<String> {
    raw.trim().parse::<u32>().ok().map(|n| n.to_string())
}

fn define_ptr(defs: &mut TestDefBuilder, f: &[&str]) {
    let Some(key) = test_key(at(f, PTR_TEST_NUM)) else { return };
    let test_num = key.as_str();
    let num = |i: usize| at(f, i).parse::<f64>().ok().filter(|v| v.is_finite());
    let (lo, hi, lo_spec, hi_spec) = (num(PTR_LO_LIMIT), num(PTR_HI_LIMIT), num(PTR_LO_SPEC), num(PTR_HI_SPEC));
    let units = nonempty(at(f, PTR_UNITS));
    // Limit Compare: empty = a result equal to either limit passes; `L` = the
    // low comparison was >= (equal fails), `H` = the high one was <=.
    let compare = at(f, PTR_LIMIT_COMPARE);
    let exclusive = |c: char| compare.contains(c).then_some(false);
    if defs.contains(test_num) {
        defs.fill(test_num, lo, hi, units, lo_spec, hi_spec);
    } else {
        defs.define(test_num, TestDef {
            name: at(f, PTR_TEST_TXT).to_string(),
            test_type: "P".to_string(),
            lo_limit: lo,
            hi_limit: hi,
            units,
            lo_spec,
            hi_spec,
            lo_limit_inclusive: exclusive('L'),
            hi_limit_inclusive: exclusive('H'),
            ..Default::default()
        });
    }
}

fn define_ftr(defs: &mut TestDefBuilder, f: &[&str]) {
    let Some(key) = test_key(at(f, FTR_TEST_NUM)) else { return };
    let test_num = key.as_str();
    defs.define(test_num, TestDef {
        name: at(f, FTR_TEST_TXT).to_string(),
        test_type: "F".to_string(),
        ..Default::default()
    });
}

fn define_tsr(defs: &mut TestDefBuilder, f: &[&str]) {
    let Some(key) = test_key(at(f, TSR_TEST_NUM)) else { return };
    defs.tsr_name(&key, at(f, TSR_TEST_NAM));
}

fn nonempty(s: &str) -> Option<String> {
    let t = s.trim();
    if t.is_empty() { None } else { Some(t.to_string()) }
}

/// Split raw ATDF text into logical records (joining continuation lines —
/// any line starting with a space is appended to the previous record, per
/// the ATDF spec) and detect the field delimiter from FAR, which must be the
/// first non-empty record. Shared by every entry point that reads ATDF text
/// (full parse, first-pass test-name scan, file-meta scan) — this used to be
/// duplicated verbatim in two of those three; a fourth copy for file-meta
/// would have made three.
///
/// Records are `Cow`: borrowed from `raw` in the normal case, and owned only for
/// the rare record that actually has a continuation line to join. This used to
/// return `Vec<String>`, which copied the entire file — one allocation per
/// record, ~2.6M of them for a 50k-die x 50-test file — to produce text that was
/// already sitting in `raw` unchanged.
fn split_atdf_records(raw: &str) -> (Vec<Cow<'_, str>>, char) {
    let mut delim: Option<char> = None;
    let mut records: Vec<Cow<'_, str>> = Vec::new();
    for line in raw.lines() {
        if line.starts_with(' ') {
            if let Some(last) = records.last_mut() {
                // A continuation: this is the only case that has to own its text.
                last.to_mut().push_str(line.trim_start());
                continue;
            }
        }
        let trimmed = line.trim();
        if !trimmed.is_empty() {
            if delim.is_none() && trimmed.starts_with("FAR:") {
                delim = trimmed.chars().nth(5);
            }
            records.push(Cow::Borrowed(trimmed));
        }
    }
    (records, delim.unwrap_or('|'))
}

// ── Metadata extraction (generic, all non-empty fields) ────────────────────────
// Emit every non-empty MIR/WIR/WRR field as a key/value pair, keyed with the
// SAME camelCase keys the STDF parser uses so faceting is format-agnostic.
// Timestamps are normalised to ISO 8601 for the same reason — see
// `atdf_time_to_iso`.
// (ATDF→STDF-key map; left = ATDF field name, right = emitted key.)
const MIR_KEYS: &[(&str, &str)] = &[
    ("SETUP_T","setupT"), ("START_T","startT"), ("LOT_ID","lotId"),
    ("PART_TYP","partType"), ("NODE_NAM","nodeName"), ("TSTR_TYP","testerType"),
    ("JOB_NAM","jobName"), ("JOB_REV","jobRev"), ("SBLOT_ID","sublotId"),
    ("OPER_NAM","operName"), ("EXEC_TYP","execType"), ("EXEC_VER","execVer"),
    ("TEST_COD","testCode"), ("TST_TEMP","testTemp"), ("USER_TXT","userText"),
    ("AUX_FILE","auxFile"), ("PKG_TYP","packageType"), ("FAMLY_ID","familyId"),
    ("DATE_COD","dateCode"), ("FACIL_ID","facilityId"), ("FLOOR_ID","floorId"),
    ("PROC_ID","processId"), ("OPER_FRQ","operFreq"), ("SPEC_NAM","specName"),
    ("SPEC_VER","specVer"), ("FLOW_ID","flowId"), ("SETUP_ID","setupId"),
    ("DSGN_REV","designRev"), ("ENG_ID","engId"), ("ROM_COD","romCode"),
    ("SERL_NUM","serialNum"), ("SUPR_NAM","supervisorName"),
    ("STAT_NUM","stationNum"), ("MODE_COD","modeCode"), ("RTST_COD","retestCode"),
    ("PROT_COD","protCode"), ("BURN_TIM","burnTime"), ("CMOD_COD","cmodCode"),
];
const WRR_KEYS: &[(&str, &str)] = &[
    ("FINISH_T","waferFinishT"), ("FABWF_ID","fabWaferId"), ("FRAME_ID","frameId"),
    ("MASK_ID","maskId"), ("USR_DESC","waferDescUser"), ("EXC_DESC","waferDescExec"),
];
// Same camelCase keys the STDF parser's wcr_fields emits, so faceting stays
// format-agnostic like every other record here. WAFR_SIZ/DIE_HT/DIE_WID are
// left as raw text — ATDF has no binary missing-value sentinel to strip (an
// absent/blank field is already just an empty string, handled generically by
// `fields_from` below, same as every other record).
const WCR_KEYS: &[(&str, &str)] = &[
    ("WAFR_SIZ","wafrSiz"), ("DIE_HT","dieHt"), ("DIE_WID","dieWid"),
    ("WF_UNITS","wfUnits"), ("WF_FLAT","wfFlat"), ("CENTER_X","centerX"),
    ("CENTER_Y","centerY"), ("POS_X","posX"), ("POS_Y","posY"),
];

/// Emitted keys carrying a timestamp. Kept as one list so the normalisation
/// below is applied by key, not re-decided at each call site.
const TIME_KEYS: &[&str] = &["setupT", "startT", "waferStartT", "waferFinishT"];

/// ATDF writes timestamps as `HH:MM:SS DD-MMM-YYYY` (e.g. `14:32:05 16-AUG-2026`),
/// which does **not** sort lexicographically — compared as plain strings they
/// order by hour-of-day, so `23:00:00 01-JAN-2020` looks later than
/// `09:00:00 31-DEC-2026`. The STDF parser emits the same keys as fixed-width
/// ISO 8601 via `epoch_to_iso`, so normalising here gives one format per key
/// across both parsers: faceting stays genuinely format-agnostic, and callers
/// that want the earliest/latest of a set (`parse_atdf_file_meta`) can just
/// compare strings.
///
/// Anything not matching the expected shape is returned trimmed but otherwise
/// unchanged — a generator that writes a bare `0`, or a vendor with its own
/// convention, keeps what it had rather than being dropped or mangled.
fn atdf_time_to_iso(raw: &str) -> String {
    let t = raw.trim();
    let Some((clock, date)) = t.split_once(' ') else { return t.to_string() };
    let mut cp = clock.split(':');
    let (Some(hh), Some(mm), Some(ss), None) = (cp.next(), cp.next(), cp.next(), cp.next()) else {
        return t.to_string();
    };
    let mut dp = date.split('-');
    let (Some(dd), Some(mon), Some(yyyy), None) = (dp.next(), dp.next(), dp.next(), dp.next()) else {
        return t.to_string();
    };
    const MONTHS: [&str; 12] = [
        "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
    ];
    let Some(mon_idx) = MONTHS.iter().position(|m| m.eq_ignore_ascii_case(mon)) else {
        return t.to_string();
    };
    let (Ok(h), Ok(mi), Ok(s), Ok(d), Ok(y)) = (
        hh.parse::<u32>(), mm.parse::<u32>(), ss.parse::<u32>(),
        dd.parse::<u32>(), yyyy.parse::<i32>(),
    ) else {
        return t.to_string();
    };
    // s may be 60 — a leap second is legal in the source and harmless here.
    if h > 23 || mi > 59 || s > 60 || d == 0 || d > 31 {
        return t.to_string();
    }
    format!("{:04}-{:02}-{:02}T{:02}:{:02}:{:02}", y, mon_idx + 1, d, h, mi, s)
}

/// The one place a raw ATDF field value becomes an emitted metadata value.
/// Currently that only means timestamp normalisation, but routing every field
/// through it keeps that decision keyed off `TIME_KEYS` rather than duplicated
/// at each `push_field` call.
fn meta_value(key: &str, value: String) -> String {
    if !TIME_KEYS.contains(&key) { return value; }
    let iso = atdf_time_to_iso(&value);
    // Kept as written (see `atdf_time_to_iso`), but counted: a bare `0` is the
    // usual "not set", anything else that did not convert is worth a warning.
    let converted = iso.len() == 19 && iso.as_bytes()[10] == b'T';
    if !converted && iso != "0" { TIMES_INVALID.with(|c| c.set(c.get() + 1)); }
    iso
}

thread_local! {
    /// Time values `meta_value` could not convert during the current parse.
    static TIMES_INVALID: std::cell::Cell<usize> = const { std::cell::Cell::new(0) };
}

fn fields_from(m: &HashMap<&str, &str>, keys: &[(&str, &str)]) -> Vec<MetaField> {
    let mut f = Vec::new();
    for (atdf, key) in keys {
        push_field(&mut f, key, nonempty(get(m, atdf)).map(|v| meta_value(key, v)));
    }
    f
}

/// Decodes an already-`field_map`'d HBR/SBR into its bin number, optional
/// name (blank text is already `""` in ATDF, no binary sentinel to strip),
/// and Pass flag. Shared by both records since they're identically shaped —
/// only the field *names* differ (HBIN_* vs SBIN_*), passed in by the caller.
fn decode_bin_record_atdf(f: &HashMap<&str, &str>, num_key: &str, pf_key: &str, nam_key: &str) -> BinRecord {
    BinRecord {
        bin: RawField::from_text(get(f, num_key)),
        name: nonempty(get(f, nam_key)),
        pass: get(f, pf_key) == "P",
    }
}


pub fn parse_atdf_from_bytes(bytes: &[u8]) -> ParseResult<ParsedStdf> {
    // Transparently unwrap a .gz or .bz2 container — see read_file::maybe_decompress.
    // Borrows (no copy) when the input isn't compressed.
    let bytes = crate::read_file::maybe_decompress(bytes)?;
    let bytes: &[u8] = &bytes;
    let raw = std::str::from_utf8(bytes)
        .map_err(ParseError::encoding_invalid)?;
    parse_atdf_str(raw, None)
}

/// Parse ATDF text. `selected: Some(set)` accumulates only those test numbers
/// (filtered second pass); `None` accumulates all. Hot records (PTR/FTR/PIR/PRR,
/// ~99% of lines) read fields positionally and key the pending PIR→PRR maps by a
/// packed (head,site) u32 — no per-record `HashMap<&str,&str>` and no per-record
/// `format!` string key. Cold records (MIR/WIR/WRR) keep `field_map`.
fn parse_atdf_str(raw: &str, selected: Option<&std::collections::HashSet<u32>>) -> ParseResult<ParsedStdf> {
    // Accumulate a test value iff there's no filter, or the filter contains it.
    let want = |test_num: u32| -> bool {
        match selected {
            None => true,
            Some(set) => set.contains(&test_num),
        }
    };
    let (records, delim) = split_atdf_records(raw);

    let mut lots = LotRecords::default();
    let mut test_defs = TestDefBuilder::default();
    let mut wafers: Vec<WaferData> = Vec::new();
    // One open wafer per test head — see OpenWafers.
    let mut open = OpenWafers::default();
    let mut sites: Vec<SiteInfo> = Vec::new();
    let mut hbin_names: HashMap<u32, String> = HashMap::new();
    let mut sbin_names: HashMap<u32, String> = HashMap::new();
    let mut pass_hbins: std::collections::HashSet<u32> = std::collections::HashSet::new();
    // Keyed by packed (head,site) u32 (see `site_key`) — avoids a `format!` string
    // key per PIR/PTR/FTR/PRR. Inner map keyed by test number.
    let mut pending_values: HashMap<u32, TestMap<f64>> = HashMap::new();
    let mut pending_pass: HashMap<u32, TestMap<bool>> = HashMap::new();
    let mut pending_site: HashMap<u32, u32> = HashMap::new();
    let mut spec = SpecCheck::default();
    TIMES_INVALID.with(|c| c.set(0));
    let mut far_seen = false;
    let mut summary_parts: Option<u64> = None;
    // Parts open on a head/site: set by PIR, taken by PRR.
    let mut open_parts: std::collections::HashSet<u32> = std::collections::HashSet::new();

    let mut raw_fields: Vec<&str> = Vec::new();
    for rec in &records {
        let colon = match rec.find(':') {
            Some(i) => i,
            None => continue,
        };
        let name = &rec[..colon];
        // One buffer for the whole file: a fresh Vec per record was ~2.6M
        // allocations on a large file, for a split that is read and discarded
        // immediately. Items borrow `records`, which outlives it.
        raw_fields.clear();
        raw_fields.extend(rec[colon + 1..].split(delim));

        match name {
            // ── Cold records (a handful per file): keep `field_map` so metadata
            //    extraction stays identical — no field can be dropped. ──
            "MIR" => {
                // The lot for the wafers that follow — see LotRecords.
                let f = field_map(MIR, &raw_fields);
                lots.set_lot(fields_from(&f, MIR_KEYS));
            }
            // WCR is file-level geometry, kept apart from lot records so it
            // survives wherever it sits relative to a MIR.
            "WCR" => {
                let f = field_map(WCR, &raw_fields);
                lots.extend_file(fields_from(&f, WCR_KEYS));
            }
            "HBR" => {
                let f = field_map(HBR, &raw_fields);
                let hbr = decode_bin_record_atdf(&f, "HBIN_NUM", "HBIN_PF", "HBIN_NAM");
                if let Some(bin) = spec.bin_record(hbr.bin) {
                    if let Some(name) = hbr.name { hbin_names.insert(bin, name); }
                    if hbr.pass { pass_hbins.insert(bin); }
                }
            }
            "SBR" => {
                let f = field_map(SBR, &raw_fields);
                let sbr = decode_bin_record_atdf(&f, "SBIN_NUM", "SBIN_PF", "SBIN_NAM");
                if let Some(bin) = spec.bin_record(sbr.bin) {
                    if let Some(name) = sbr.name { sbin_names.insert(bin, name); }
                }
            }
            "SDR" => {
                // Site description → ParsedStdf.sites, as the STDF parser fills it, and the equipment it names for the wafers of
                // its head and site group (see LotRecords).
                let f = field_map(SDR, &raw_fields);
                let (head, grp, site_list, equipment) = atdf_sdr(&f);
                for site in site_list {
                    sites.push(SiteInfo { head_num: head as u32, site_num: site });
                }
                lots.add_equipment(head, grp, equipment);
            }
            "WIR" => {
                let f = field_map(WIR, &raw_fields);
                let head = atdf_head(get(&f, "HEAD_NUM"));
                let grp: u8 = get(&f, "SITE_GRP").parse().unwrap_or(255);
                let mut fields = Vec::new();
                // The probe head, and the site group (255 is "not specified"), as the STDF reader emits them.
                push_field(&mut fields, "headNum", Some(head.to_string()));
                if grp != 255 { push_field(&mut fields, "siteGroup", Some(grp.to_string())); }
                push_field(&mut fields, "waferStartT",
                    nonempty(get(&f, "START_T")).map(|v| meta_value("waferStartT", v)));
                fields.extend(lots.equipment_for(head, grp));
                open.wir(head, get(&f, "WAFER_ID").to_string(), fields, &mut lots, &mut wafers);
            }
            "WRR" => {
                let f = field_map(WRR, &raw_fields);
                if let Some(mut w) = open.wrr(atdf_head(get(&f, "HEAD_NUM"))) {
                    w.fields.extend(fields_from(&f, WRR_KEYS));
                    let wid = get(&f, "WAFER_ID");
                    if !wid.is_empty() {
                        w.wafer_id = wid.to_string();
                        w.wafer_id_placeholder = false;
                    }
                    w.part_count = get(&f, "PART_CNT").parse().ok();
                    w.good_count = get(&f, "GOOD_CNT").parse().ok();
                    w.fail_count = match (w.part_count, w.good_count) {
                        (Some(p), Some(g)) => Some(p.saturating_sub(g)),
                        _ => None,
                    };
                    lots.push_wafer(&mut wafers, w);
                }
            }
            // ── Hot records (~99% of lines): positional field access, packed
            //    (head,site) u32 keys, and the `want` filter gate. No per-record
            //    HashMap, no per-record `format!` key. ──
            "PIR" => {
                let key = site_key(at(&raw_fields, PIR_HEAD_NUM), at(&raw_fields, PIR_SITE_NUM));
                let site: u32 = at(&raw_fields, PIR_SITE_NUM).parse().unwrap_or(1);
                if !open_parts.insert(key) { spec.part_unfinished(); }
                pending_site.insert(key, site);
                pending_values.insert(key, TestMap::new());
                pending_pass.insert(key, TestMap::new());
            }
            "PTR" => {
                let Some(test_num) = spec.test_number(at(&raw_fields, PTR_TEST_NUM)) else { continue };
                let key = site_key(at(&raw_fields, PTR_HEAD_NUM), at(&raw_fields, PTR_SITE_NUM));
                define_ptr(&mut test_defs, &raw_fields);
                if want(test_num) {
                    // A result outside any PIR..PRR belongs to no die, as in the STDF reader.
                    if !open_parts.contains(&key) { spec.result_outside_part(); continue; }
                    let flags = ResultFlags::from_atdf(at(&raw_fields, PTR_ALARM_FLAGS));
                    if let Ok(result) = at(&raw_fields, PTR_RESULT).parse::<f64>() {
                        if let Some(v) = spec.result(flags, result) {
                            if let Some(vals) = pending_values.get_mut(&key) {
                                vals.insert(test_num, v);
                            }
                        }
                    } else if !at(&raw_fields, PTR_RESULT).trim().is_empty() {
                        // Text where a number belongs: counted with the unusable results.
                        spec.result_unreadable();
                    }
                    if let Some(p) = flags.verdict(atdf_verdict(at(&raw_fields, PTR_PASS_FAIL))) {
                        if let Some(passes) = pending_pass.get_mut(&key) {
                            passes.insert(test_num, p);
                        }
                    }
                }
            }
            "FTR" => {
                let Some(test_num) = spec.test_number(at(&raw_fields, FTR_TEST_NUM)) else { continue };
                let key = site_key(at(&raw_fields, FTR_HEAD_NUM), at(&raw_fields, FTR_SITE_NUM));
                define_ftr(&mut test_defs, &raw_fields);
                if want(test_num) {
                    // Functional outcomes are verdicts, not values: they go to the pass
                    // channel; no verdict records nothing (never a fabricated fail).
                    let flags = ResultFlags::from_atdf(at(&raw_fields, FTR_ALARM_FLAGS));
                    if let Some(p) = flags.verdict(atdf_verdict(at(&raw_fields, FTR_PASS_FAIL))) {
                        if let Some(passes) = pending_pass.get_mut(&key) {
                            passes.insert(test_num, p);
                        } else {
                            spec.result_outside_part();
                        }
                    }
                }
            }
            "TSR" => define_tsr(&mut test_defs, &raw_fields),
            "MPR" => spec.mpr_not_read(),
            "FAR" => { if far_seen { spec.far_repeated(); } far_seen = true; }
            "PCR" => {
                // HEAD_NUM blank or 255 covers every head; PART_CNT is the third field.
                let head = at(&raw_fields, 0).trim();
                if head.is_empty() || head == "255" {
                    if let Ok(n) = at(&raw_fields, 2).trim().parse::<u32>() {
                        summary_parts = Some(summary_parts.unwrap_or(0) + n as u64);
                    }
                }
            }
            "PRR" => {
                // A blank or -32768 X/Y is a die with no recorded position —
                // kept unpositioned rather than dropped. One missing or
                // invalid coordinate leaves the whole die unpositioned rather
                // than losing its test data (see `SpecCheck::position`).
                let pos = spec.position(
                    RawField::from_text(at(&raw_fields, PRR_X_COORD)),
                    RawField::from_text(at(&raw_fields, PRR_Y_COORD)),
                );
                let (x, y) = (pos.map(|p| p.0), pos.map(|p| p.1));
                let key = site_key(at(&raw_fields, PRR_HEAD_NUM), at(&raw_fields, PRR_SITE_NUM));
                if !open_parts.remove(&key) { spec.part_without_pir(); }
                // PRR PART_FLG's abort code: `Y` = testing ended abnormally.
                if at(&raw_fields, PRR_ABORT_CODE).trim().eq_ignore_ascii_case("Y") { spec.part_aborted(); }
                let site_num = pending_site.remove(&key);
                let test_values = pending_values.remove(&key).unwrap_or_default();
                let test_pass = pending_pass.remove(&key).unwrap_or_default();
                let hbin = spec.hard_bin(RawField::from_text(at(&raw_fields, PRR_HARD_BIN)));
                let sbin = spec.soft_bin(RawField::from_text(at(&raw_fields, PRR_SOFT_BIN)));
                let part_id = part_id_text(at(&raw_fields, PRR_PART_ID));
                // Retest code: `I` = supersedes the same part ID, `C` = the same X/Y.
                let supersedes = match at(&raw_fields, PRR_RETEST_CODE) {
                    c if c.eq_ignore_ascii_case("I") => Some("partId"),
                    c if c.eq_ignore_ascii_case("C") => Some("position"),
                    _ => None,
                };
                open.die(atdf_head(at(&raw_fields, PRR_HEAD_NUM)),
                    DieResult { x, y, die_index: None, hbin, sbin, site_num, part_id, supersedes, test_values, test_pass });
            }
            _ => {}
        }
    }

    for _ in &open_parts { spec.part_unfinished(); }
    for _ in 0..TIMES_INVALID.with(|c| c.get()) { spec.time_invalid(); }
    let wafer_end = open.finish(&mut lots, &mut wafers);

    let mut warnings = spec.warnings();
    warnings.extend(wafer_end);
    warnings.extend(position_warnings(&wafers));
    let meta = lots.finish(&mut wafers, &mut warnings);
    warnings.extend(consistency_warnings(&wafers, summary_parts));
    let hbin_defs = finish_bin_defs(hbin_names);
    let sbin_defs = finish_bin_defs(sbin_names);
    let mut pass_hbins: Vec<u32> = pass_hbins.into_iter().collect();
    pass_hbins.sort_unstable();
    let test_defs = test_defs.finish();
    Ok(ParsedStdf { meta, wafers, test_defs, sites, hbin_defs, sbin_defs, pass_hbins, warnings })
}

#[cfg(feature = "native")]
pub fn parse_atdf_sync(path: String) -> ParseResult<ParsedStdf> {
    let text = crate::read_file::read_text(&path)?;
    parse_atdf_str(&text, None)
}

// ── First-pass test name scan ─────────────────────────────────────────────────

/// Scans the file for PTR/FTR records only, collecting test names and limits.
/// Does not accumulate die results. Returns a flat map of test_num string → TestDef.
pub fn parse_atdf_test_names(bytes: &[u8]) -> ParseResult<crate::types::ScanResult> {
    // Transparently unwrap a .gz or .bz2 container — see read_file::maybe_decompress.
    // Borrows (no copy) when the input isn't compressed.
    let bytes = crate::read_file::maybe_decompress(bytes)?;
    let bytes: &[u8] = &bytes;
    let raw = std::str::from_utf8(bytes)
        .map_err(ParseError::encoding_invalid)?;
    parse_atdf_test_names_str(raw)
}

fn parse_atdf_test_names_str(raw: &str) -> ParseResult<crate::types::ScanResult> {
    let (records, delim) = split_atdf_records(raw);

    let mut test_defs = TestDefBuilder::default();
    let mut pir_count: u32 = 0;

    let mut raw_fields: Vec<&str> = Vec::new();
    for rec in &records {
        let colon = match rec.find(':') {
            Some(i) => i,
            None => continue,
        };
        let name = &rec[..colon];
        // One buffer for the whole file: a fresh Vec per record was ~2.6M
        // allocations on a large file, for a split that is read and discarded
        // immediately. Items borrow `records`, which outlives it.
        raw_fields.clear();
        raw_fields.extend(rec[colon + 1..].split(delim));

        match name {
            "PIR" => { pir_count += 1; }
            "PTR" => define_ptr(&mut test_defs, &raw_fields),
            "FTR" => define_ftr(&mut test_defs, &raw_fields),
            "TSR" => define_tsr(&mut test_defs, &raw_fields),
            _ => {}
        }
    }

    Ok(crate::types::ScanResult { test_defs: test_defs.finish(), die_count: pir_count })
}

/// Fast metadata-only scan for the file-filter table — the ATDF twin of
/// `parse_stdf.rs`'s `parse_stdf_file_meta`. ATDF has no binary records to
/// skip over (it's already line-based text), so this is simply "only handle
/// MIR/SDR/WIR/WRR line names, ignore everything else" rather than any kind
/// of seek/skip — reuses the same field tables and helpers the full parse
/// uses for these same four record types.
pub fn parse_atdf_file_meta(bytes: &[u8]) -> ParseResult<crate::types::FileMeta> {
    // Transparently unwrap a .gz or .bz2 container — see read_file::maybe_decompress.
    // Borrows (no copy) when the input isn't compressed.
    let bytes = crate::read_file::maybe_decompress(bytes)?;
    let bytes: &[u8] = &bytes;
    let raw = std::str::from_utf8(bytes)
        .map_err(ParseError::encoding_invalid)?;
    parse_atdf_file_meta_str(raw)
}

fn parse_atdf_file_meta_str(raw: &str) -> ParseResult<crate::types::FileMeta> {
    let (records, delim) = split_atdf_records(raw);

    let mut lot_meta = LotMeta::default();
    let mut wafer_count: u32 = 0;
    let mut earliest_start: Option<String> = None;
    let mut latest_finish: Option<String> = None;
    let mut site_nums: std::collections::HashSet<u32> = std::collections::HashSet::new();
    // The equipment the file's SDRs name, as the file filter shows it: only what they all agree on.
    let mut equipment = LotRecords::default();

    let mut raw_fields: Vec<&str> = Vec::new();
    for rec in &records {
        let colon = match rec.find(':') {
            Some(i) => i,
            None => continue,
        };
        let name = &rec[..colon];
        // One buffer for the whole file: a fresh Vec per record was ~2.6M
        // allocations on a large file, for a split that is read and discarded
        // immediately. Items borrow `records`, which outlives it.
        raw_fields.clear();
        raw_fields.extend(rec[colon + 1..].split(delim));

        match name {
            "MIR" => {
                let f = field_map(MIR, &raw_fields);
                lot_meta.fields = fields_from(&f, MIR_KEYS);
            }
            "SDR" => {
                let f = field_map(SDR, &raw_fields);
                let (head, grp, site_list, fields) = atdf_sdr(&f);
                site_nums.extend(site_list);
                equipment.add_equipment(head, grp, fields);
            }
            // Both comparisons are plain string compares, which is only sound
            // because meta_value has normalised these to fixed-width ISO 8601
            // — see atdf_time_to_iso.
            "WIR" => {
                wafer_count += 1;
                let f = field_map(WIR, &raw_fields);
                if let Some(t) = nonempty(get(&f, "START_T")).map(|v| meta_value("waferStartT", v)) {
                    if earliest_start.as_deref().map_or(true, |cur| t.as_str() < cur) {
                        earliest_start = Some(t);
                    }
                }
            }
            "WRR" => {
                let f = field_map(WRR, &raw_fields);
                if let Some(t) = nonempty(get(&f, "FINISH_T")).map(|v| meta_value("waferFinishT", v)) {
                    if latest_finish.as_deref().map_or(true, |cur| t.as_str() > cur) {
                        latest_finish = Some(t);
                    }
                }
            }
            _ => {}
        }
    }

    lot_meta.fields.extend(equipment.common_equipment());
    Ok(crate::types::FileMeta {
        lot_meta,
        wafer_count,
        earliest_start,
        latest_finish,
        site_count: if site_nums.is_empty() { None } else { Some(site_nums.len() as u32) },
    })
}

// ── Filtered parse ────────────────────────────────────────────────────────────

/// Like `parse_atdf_from_bytes` but skips die accumulation for test numbers not
/// in `selected`. Test defs are still registered for all tests.
pub fn parse_atdf_from_bytes_filtered(
    bytes: &[u8],
    selected: &std::collections::HashSet<u32>,
) -> ParseResult<ParsedStdf> {
    let bytes = crate::read_file::maybe_decompress(bytes)?;
    let raw = std::str::from_utf8(&bytes)
        .map_err(ParseError::encoding_invalid)?;
    parse_atdf_str(raw, Some(selected))
}


#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn tmp(content: &str) -> std::path::PathBuf {
        let mut f = tempfile::NamedTempFile::new().unwrap();
        f.write_all(content.as_bytes()).unwrap();
        f.into_temp_path().keep().unwrap()
    }

    fn far() -> &'static str { "FAR:A|4\n" }

    fn mir_full() -> String {
        // ATDF MIR order — SBLOT_ID is field 11 (index 10). It used to sit at
        // index 30 here, matching the parser's old, non-spec layout.
        let mut fields = vec![""; 11];
        fields[0]  = "LOT-01";
        fields[1]  = "WIDGET";
        fields[2]  = "JOB1";
        fields[3]  = "NODE1";
        fields[4]  = "TSTR-A";
        fields[10] = "SUBLOT-1";
        format!("MIR:{}\n", fields.join("|"))
    }

    /// Arguments in STDF order for readability; written in the ATDF order.
    #[allow(clippy::too_many_arguments)]
    fn wcr(
        wafr_siz: &str, die_ht: &str, die_wid: &str, wf_units: &str, wf_flat: &str,
        center_x: &str, center_y: &str, pos_x: &str, pos_y: &str,
    ) -> String {
        format!("WCR:{wf_flat}|{pos_x}|{pos_y}|{wafr_siz}|{die_ht}|{die_wid}|{wf_units}|{center_x}|{center_y}\n")
    }

    fn hbr(bin: u32, cnt: u32, pf: &str, name: &str) -> String {
        format!("HBR:1|255|{bin}|{cnt}|{pf}|{name}\n")
    }
    fn sbr(bin: u32, cnt: u32, pf: &str, name: &str) -> String {
        format!("SBR:1|255|{bin}|{cnt}|{pf}|{name}\n")
    }

    fn wir(id: &str) -> String { format!("WIR:1||1|{id}\n") }
    fn wrr(id: &str, part: u32, good: u32) -> String {
        // HEAD|FINISH_T|PART_CNT|WAFER_ID|SITE_GRP|RTST_CNT|ABRT_CNT|GOOD_CNT
        format!("WRR:1||{part}|{id}|||0|{good}\n")
    }
    fn pir(head: u8, site: u8) -> String { format!("PIR:{head}|{site}\n") }
    fn prr(head: u8, site: u8, x: i32, y: i32, hbin: u32, sbin: u32) -> String {
        format!("PRR:{head}|{site}|1|4|P|{hbin}|{sbin}|{x}|{y}\n")
    }
    fn ptr_rec(tnum: &str, head: u8, site: u8, result: f64, lo: f64, hi: f64, txt: &str, units: &str) -> String {
        format!("PTR:{tnum}|{head}|{site}|{result}|P||{txt}||L|{units}|{lo}|{hi}\n")
    }
    fn ftr_rec(tnum: &str, head: u8, site: u8, pass: bool) -> String {
        format!("FTR:{tnum}|{head}|{site}|{}\n", if pass { "P" } else { "F" })
    }
    fn one_wafer(id: &str, inner: &str) -> String {
        format!("{}{}{}{}{}", far(), mir_full(), wir(id), inner, wrr(id, 4, 3))
    }

    /// Same STDF V4 rules as the binary parser.
    #[test]
    fn prr_and_hbr_follow_stdf_v4_bin_rules() {
        let inner = [
            pir(1, 1), "PRR:1|1|1|4|P||65535|0|0\n".to_string(),
            pir(1, 1), "PRR:1|1|1|4|P|0|65535|1|0\n".to_string(),
            pir(1, 1), "PRR:1|1|1|4|P|40000|2|2|0\n".to_string(),
            pir(1, 1), "PRR:1|1|1|4|P|3|3|-32768|5\n".to_string(),
        ].concat();
        let text = format!("{}HBR:1|255||5|P|Ghost\n", one_wafer("W1", &inner));
        let r = parse_atdf_str(&text, None).unwrap();
        let dies = &r.wafers[0].results;
        assert_eq!((dies[0].hbin, dies[0].sbin), (None, None), "no bins in the record means no bins, never bin 1");
        assert_eq!((dies[1].hbin, dies[1].sbin), (Some(0), None), "65535 is no soft bin, never the hard bin");
        assert_eq!((dies[2].hbin, dies[2].sbin), (None, Some(2)), "a hard bin above 32767 is invalid");
        assert_eq!((dies[3].x, dies[3].y), (None, None), "-32768 is STDF's missing coordinate");
        assert!(r.pass_hbins.is_empty() && r.hbin_defs.is_empty(), "an HBR with no bin number is not bin 0");
        let bins = r.warnings.iter().find(|w| w.code == "bin-invalid").expect("bin-invalid");
        assert!(bins.message.contains("1 die(s) had no hard bin"), "{}", bins.message);
        assert!(bins.message.contains("1 die(s) had a hard bin outside"), "{}", bins.message);
        assert!(bins.message.contains("1 bin summary record(s)"), "{}", bins.message);
        assert!(!r.warnings.iter().any(|w| w.code == "coordinate-invalid"), "missing is not invalid");
    }

    /// PART_ID is text; the retest code `I`/`C` says which record is superseded.
    #[test]
    fn part_id_is_text_and_retest_code_passes_through() {
        let inner = [
            pir(1, 1), "PRR:1|1|A12-003|4|P|1|1|0|0\n".to_string(),
            pir(1, 1), "PRR:1|1|A12-003|4|P|1|1|0|0|C\n".to_string(),
            pir(1, 1), "PRR:1|1|9|4|P|1|1|1|0|I\n".to_string(),
        ].concat();
        let r = parse_atdf_str(&one_wafer("W1", &inner), None).unwrap();
        let d = &r.wafers[0].results;
        assert_eq!((d[0].part_id.as_deref(), d[0].supersedes), (Some("A12-003"), None));
        assert_eq!(d[1].supersedes, Some("position"));
        assert_eq!((d[2].part_id.as_deref(), d[2].supersedes), (Some("9"), Some("partId")));
    }

    /// Test limits and spec limits are separate fields (PTR fields 11-12 and 16-17).
    #[test]
    fn ptr_reads_spec_limits_apart_from_test_limits() {
        let ptr = "PTR:5|1|1|1.0|P||Vth|||V|0.5|5.5||||0.25|6.0\n".to_string();
        let r = parse_atdf_str(&one_wafer("W1", &(pir(1, 1) + &ptr + &prr(1, 1, 0, 0, 1, 1))), None).unwrap();
        let d = &r.test_defs["5"];
        assert_eq!((d.lo_limit, d.hi_limit, d.lo_spec, d.hi_spec), (Some(0.5), Some(5.5), Some(0.25), Some(6.0)));
    }

    /// Limit Compare (field 9): empty = equal passes; `L`/`H` = equal fails.
    #[test]
    fn ptr_limit_compare_sets_exclusive_limits() {
        let def = |cmp: &str| {
            let ptr = format!("PTR:5|1|1|1.0|P||Vth||{cmp}|V|0.5|5.5\n");
            let r = parse_atdf_str(&one_wafer("W1", &(pir(1, 1) + &ptr + &prr(1, 1, 0, 0, 1, 1))), None).unwrap();
            let d = &r.test_defs["5"];
            (d.lo_limit_inclusive, d.hi_limit_inclusive)
        };
        assert_eq!(def(""), (None, None));
        assert_eq!(def("L"), (Some(false), None));
        assert_eq!(def("H"), (None, Some(false)));
        assert_eq!(def("LH"), (Some(false), Some(false)));
    }

    /// A WIR with no WRR is closed by the next WIR instead of losing its dies.
    #[test]
    fn a_missing_wrr_keeps_the_wafer() {
        let text = format!("{}{}{}{}{}{}{}",
            far(), mir_full(),
            wir("W1"), pir(1, 1) + &prr(1, 1, 0, 0, 1, 1),
            wir("W2"), pir(1, 1) + &prr(1, 1, 1, 0, 1, 1),
            wrr("W2", 1, 1));
        let r = parse_atdf_str(&text, None).unwrap();
        let ids: Vec<&str> = r.wafers.iter().map(|w| w.wafer_id.as_str()).collect();
        assert_eq!(ids, ["W1", "W2"]);
        assert!(r.warnings.iter().any(|w| w.code == "wafer-end-missing"));
    }

    /// Same naming rule as the STDF parser: first TEST_TXT, never renamed,
    /// a non-empty TSR TEST_NAM overwrites; FTR names come from TEST_TXT.
    #[test]
    fn test_names_first_record_then_tsr() {
        let ftr_with_txt = |num: u32, txt: &str| {
            let mut f = vec![num.to_string(), "1".into(), "1".into(), "P".into()];
            f.resize(20, String::new());
            f.push(txt.to_string());
            format!("FTR:{}\n", f.join("|"))
        };
        let inner = [
            pir(1, 1),
            ptr_rec("1", 1, 1, 1.0, 0.0, 2.0, "first", "V"),
            ptr_rec("1", 1, 1, 1.0, 0.0, 2.0, "second", "V"),
            ptr_rec("2", 1, 1, 1.0, 0.0, 2.0, "", "V"),
            ftr_with_txt(3, "Check Driver"),
            prr(1, 1, 0, 0, 1, 1),
        ].concat();
        let text = format!("{}TSR:1|1|2|Leakage|P\nTSR:1|1|1||P\nMPR:9|1|1\n", one_wafer("W1", &inner));
        let full = parse_atdf_str(&text, None).unwrap();
        let name = |k: &str| full.test_defs.get(k).map(|d| d.name.as_str());
        assert_eq!(name("1"), Some("first"));
        assert_eq!(name("2"), Some("Leakage"));
        assert_eq!(name("3"), Some("Check Driver"), "FTR name from its TEST_TXT field");
        assert!(full.warnings.iter().any(|w| w.code == "records-not-read"));

        let scan = parse_atdf_test_names_str(&text).unwrap();
        for k in ["1", "2", "3"] {
            assert_eq!(scan.test_defs.get(k).map(|d| d.name.as_str()), name(k), "scan disagrees on {k}");
        }
    }

    /// ATDF alarm flags carry the STDF usefulness rule; `A` is a pass.
    #[test]
    fn ptr_alarm_flags_and_alternate_limit_pass() {
        let inner = [
            pir(1, 1),
            "PTR:1|1|1|0.0|F\n".to_string(),        // failing zero: a real reading
            "PTR:2|1|1|3.5|P|D\n".to_string(),      // drift error: no value, verdict kept
            "PTR:3|1|1|2.0||N\n".to_string(),       // not executed: nothing
            "PTR:4|1|1|1.5|A\n".to_string(),        // passed alternate limits
            "PTR:5|1|1|9.0|F|H\n".to_string(),      // above the high limit: still a reading
            "FTR:6|1|1|P|N\n".to_string(),          // not executed: no verdict
            prr(1, 1, 0, 0, 1, 1),
        ].concat();
        let r = parse_atdf_str(&one_wafer("W1", &inner), None).unwrap();
        let d = &r.wafers[0].results[0];
        assert_eq!(d.test_values.get("1"), Some(&0.0));
        assert_eq!(d.test_values.get("2"), None);
        assert_eq!(d.test_pass.get("2"), Some(&true));
        assert_eq!(d.test_values.get("3"), None);
        assert_eq!(d.test_pass.get("3"), None);
        assert_eq!(d.test_pass.get("4"), Some(&true), "A is a pass");
        assert_eq!(d.test_values.get("5"), Some(&9.0));
        assert_eq!(d.test_pass.get("6"), None);
        assert!(r.warnings.iter().any(|w| w.code == "result-unusable"));
    }

    #[test]
    fn meta_extracted_from_mir() {
        let text = one_wafer("W1", &(pir(1,1) + &prr(1,1,0,0,1,1)));
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.meta.get("lotId"), Some("LOT-01"));
        assert_eq!(result.meta.get("partType"), Some("WIDGET"));
        assert_eq!(result.meta.get("jobName"), Some("JOB1"));
        assert_eq!(result.meta.get("nodeName"), Some("NODE1"));
        assert_eq!(result.meta.get("testerType"), Some("TSTR-A"));
        assert_eq!(result.meta.get("sublotId"), Some("SUBLOT-1"));
    }

    /// Pins the MIR, WCR and WRR layouts to the ATDF specification itself rather
    /// than to this crate's own writers — every earlier test used helpers built
    /// to the same wrong layouts as the parser, so they could never disagree.
    /// MIR and WCR are the spec's sample records verbatim (MIR cut after
    /// TST_TEMP); the WRR line is spec-shaped with distinct values per count.
    #[test]
    fn spec_sample_records_parse_to_the_right_fields() {
        let text = format!(
            "{}{}{}{}{}{}",
            far(),
            "MIR:A3002B|80386|80386HOT|akbar|J971|8:14:59 23-JUL-1992|8:23:02 23-JUL-1992|Sandy|P|1|2B|HOT|N|3.1.2|IG900|2.4|||300|100\n",
            "WCR:D|R|D|5|.3|.25|1|23|19\n",
            wir("W01"),
            pir(1,1) + &prr(1,1,0,0,1,1),
            "WRR:1|11:02:42 23-JUL-1992|492|W01|3|5|11|470|480|MOS-4|F54|S3-1|Glass buildup|Yield alarm\n",
        );
        let r = parse_atdf_str(&text, None).unwrap();
        for (key, want) in [
            ("lotId", "A3002B"), ("partType", "80386"), ("jobName", "80386HOT"),
            ("nodeName", "akbar"), ("testerType", "J971"),
            ("setupT", "1992-07-23T08:14:59"), ("startT", "1992-07-23T08:23:02"),
            ("operName", "Sandy"), ("sublotId", "2B"), ("testCode", "HOT"),
            ("jobRev", "3.1.2"), ("execType", "IG900"), ("execVer", "2.4"), ("testTemp", "100"),
            ("modeCode", "P"), ("stationNum", "1"), ("retestCode", "N"),
            ("wfFlat", "D"), ("posX", "R"), ("posY", "D"), ("wafrSiz", "5"),
            ("dieHt", ".3"), ("dieWid", ".25"), ("wfUnits", "1"), ("centerX", "23"), ("centerY", "19"),
        ] {
            assert_eq!(r.meta.get(key), Some(want), "{key}");
        }
        let w = &r.wafers[0];
        assert_eq!(w.part_count, Some(492));
        assert_eq!(w.good_count, Some(470), "GOOD_CNT is field 8, after RTST_CNT and ABRT_CNT");
        let field = |k: &str| w.fields.iter().find(|f| f.key == k).map(|f| f.value.clone());
        assert_eq!(field("fabWaferId").as_deref(), Some("MOS-4"));
        assert_eq!(field("frameId").as_deref(), Some("F54"));
        assert_eq!(field("maskId").as_deref(), Some("S3-1"));
    }

    #[test]
    fn concatenated_lots_label_each_wafer_with_its_own_lot() {
        let die = pir(1,1) + &prr(1,1,0,0,1,1);
        let second = format!("{}{}{}{}", mir_full().replace("LOT-01", "LOT-02"), wir("W1"), die, wrr("W1", 4, 3));
        let text = one_wafer("W1", &die) + &second;
        for r in [
            parse_atdf_str(&text, None).unwrap(),
            parse_atdf_str(&text, Some(&std::collections::HashSet::new())).unwrap(),
        ] {
            assert_eq!(r.wafers.len(), 2);
            let lot = |i: usize| r.wafers[i].fields.iter()
                .find(|f| f.key == "lotId").map(|f| f.value.clone());
            assert_eq!(lot(0).as_deref(), Some("LOT-01"));
            assert_eq!(lot(1).as_deref(), Some("LOT-02"));
            assert_eq!(r.meta.get("partType"), Some("WIDGET"));
            assert_eq!(r.meta.get("lotId"), None);
            assert!(r.warnings.iter().any(|w| w.code == "multiple-lot-records"
                && w.message.contains("2 lot records")));
        }
    }

    #[test]
    fn empty_mir_yields_none_meta() {
        let text = format!("{}MIR:\n", far());
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert!(result.meta.get("lotId").is_none());
        assert!(result.meta.get("partType").is_none());
    }

    #[test]
    fn wcr_fields_are_extracted_into_lot_meta() {
        let text = format!(
            "{}{}{}{}{}{}",
            far(), mir_full(), wcr("300","17.6","17.6","3","D","0","0","R","U"),
            wir("W1"), pir(1,1) + &prr(1,1,0,0,1,1), wrr("W1",1,1),
        );
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.meta.get("wafrSiz"), Some("300"));
        assert_eq!(result.meta.get("dieHt"), Some("17.6"));
        assert_eq!(result.meta.get("dieWid"), Some("17.6"));
        assert_eq!(result.meta.get("wfUnits"), Some("3"));
        assert_eq!(result.meta.get("wfFlat"), Some("D"));
        assert_eq!(result.meta.get("centerX"), Some("0"));
        assert_eq!(result.meta.get("centerY"), Some("0"));
        assert_eq!(result.meta.get("posX"), Some("R"));
        assert_eq!(result.meta.get("posY"), Some("U"));
    }

    #[test]
    fn wcr_blank_fields_are_omitted_not_emitted() {
        let text = format!(
            "{}{}{}{}{}{}",
            far(), mir_full(), wcr("","","","","","","","",""),
            wir("W1"), pir(1,1) + &prr(1,1,0,0,1,1), wrr("W1",1,1),
        );
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.meta.get("wafrSiz"), None);
        assert_eq!(result.meta.get("wfFlat"), None);
        assert_eq!(result.meta.get("centerX"), None);
    }

    #[test]
    fn wcr_wf_units_zero_is_still_emitted_as_a_real_value() {
        // "0" (Unknown) is itself a meaningful enum value here, not a blank
        // field — must not be treated the same as an omitted one.
        let text = format!(
            "{}{}{}{}{}{}",
            far(), mir_full(), wcr("","","","0","","","","",""),
            wir("W1"), pir(1,1) + &prr(1,1,0,0,1,1), wrr("W1",1,1),
        );
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.meta.get("wfUnits"), Some("0"));
    }

    #[test]
    fn hbr_sbr_fields_are_extracted() {
        let text = format!(
            "{}{}{}{}{}{}{}{}",
            far(), mir_full(),
            hbr(1, 500, "P", "Pass"), hbr(2, 20, "F", "Fail"), sbr(10, 5, "F", "Leakage Fail"),
            wir("W1"), pir(1,1) + &prr(1,1,0,0,1,1), wrr("W1",1,1),
        );
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.hbin_defs.iter().find(|d| d.bin == 1).map(|d| d.name.as_str()), Some("Pass"));
        assert_eq!(result.hbin_defs.iter().find(|d| d.bin == 2).map(|d| d.name.as_str()), Some("Fail"));
        assert_eq!(result.sbin_defs.iter().find(|d| d.bin == 10).map(|d| d.name.as_str()), Some("Leakage Fail"));
        assert_eq!(result.pass_hbins, vec![1]);
    }

    #[test]
    fn hbr_blank_name_is_omitted_but_still_counts_for_pass_hbins() {
        let text = format!(
            "{}{}{}{}{}{}",
            far(), mir_full(), hbr(1, 500, "P", ""),
            wir("W1"), pir(1,1) + &prr(1,1,0,0,1,1), wrr("W1",1,1),
        );
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert!(result.hbin_defs.iter().find(|d| d.bin == 1).is_none());
        assert_eq!(result.pass_hbins, vec![1]);
    }

    #[test]
    fn hbr_sbr_fields_also_reach_the_filtered_parse_entry_point() {
        let text = format!(
            "{}{}{}{}{}{}",
            far(), mir_full(), hbr(1, 500, "P", "Pass"),
            wir("W1"), pir(1,1) + &prr(1,1,0,0,1,1), wrr("W1",1,1),
        );
        let bytes = text.as_bytes();
        let result = parse_atdf_from_bytes_filtered(bytes, &std::collections::HashSet::new()).unwrap();
        assert_eq!(result.hbin_defs[0].name, "Pass");
        assert_eq!(result.pass_hbins, vec![1]);
    }

    #[test]
    fn single_wafer_parsed() {
        let inner = pir(1,1) + &prr(1,1,0,0,1,1);
        let text = one_wafer("W01", &inner);
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers.len(), 1);
        assert_eq!(result.wafers[0].wafer_id, "W01");
    }

    #[test]
    fn wrr_wafer_id_overrides_wir() {
        let inner = pir(1,1) + &prr(1,1,0,0,1,1);
        let text = format!("{}{}{}{}{}", far(), mir_full(), wir("WIR-ID"), inner, wrr("WRR-ID", 1, 1));
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers[0].wafer_id, "WRR-ID");
    }

    #[test]
    fn fallback_wafer_id_when_wir_empty() {
        let inner = pir(1,1) + &prr(1,1,0,0,1,1);
        let text = format!("{}{}WIR:1||1|\n{}{}", far(), mir_full(), inner, wrr("", 1, 1));
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers[0].wafer_id, "W1");
    }

    #[test]
    fn multiple_wafers() {
        let w1 = wir("W01") + &pir(1,1) + &prr(1,1,0,0,1,1) + &wrr("W01", 1, 1);
        let w2 = wir("W02") + &pir(1,1) + &prr(1,1,1,1,1,1) + &wrr("W02", 1, 1);
        let text = format!("{}{}{}{}", far(), mir_full(), w1, w2);
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers.len(), 2);
        assert_eq!(result.wafers[0].wafer_id, "W01");
        assert_eq!(result.wafers[1].wafer_id, "W02");
    }

    #[test]
    fn sdr_populates_sites() {
        // Parity with the STDF parser, which fills ParsedStdf.sites from SDR.
        let inner = pir(1,1) + &prr(1,1,0,0,1,1);
        let text = format!("{}{}SDR:1|1|1,2,3,4\n{}{}{}", far(), mir_full(), wir("W01"), inner, wrr("W01", 1, 1));
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        let site_nums: Vec<u32> = result.sites.iter().map(|s| s.site_num).collect();
        assert_eq!(site_nums, vec![1, 2, 3, 4]);
        assert!(result.sites.iter().all(|s| s.head_num == 1));
    }

    /// The spec's own SDR sample (`SDR:2|4|5,6,7,8|Delta Flex|D511||B101|17`): the site numbers are one comma-separated field, and
    /// the equipment that follows (handler type and ID, then the probe card's type left blank and its ID) is not read as sites.
    #[test]
    fn sdr_reads_the_site_array_and_the_equipment_as_the_spec_lays_it_out() {
        let inner = pir(2,5) + &prr(2,5,0,0,1,1);
        let wir2 = "WIR:2||4|W01\n";
        let wrr2 = "WRR:2|||W01|4||||1\n";
        let text = format!("{}{}SDR:2|4|5,6,7,8|Delta Flex|D511||B101|17\n{}{}{}", far(), mir_full(), wir2, inner, wrr2);
        let path = tmp(&text);
        let r = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        let sites: Vec<u32> = r.sites.iter().map(|s| s.site_num).collect();
        assert_eq!(sites, vec![5, 6, 7, 8], "B101 and 17 are not sites");
        assert!(r.sites.iter().all(|s| s.head_num == 2));
        let w = &r.wafers[0];
        let get = |k: &str| w.fields.iter().find(|f| f.key == k).map(|f| f.value.as_str());
        assert_eq!((get("handlerType"), get("handlerId"), get("probeCardType"), get("probeCardId")),
                   (Some("Delta Flex"), Some("D511"), None, Some("B101")));
        assert_eq!(get("loadBoardType"), Some("17"));
        assert_eq!((get("headNum"), get("siteGroup")), (Some("2"), Some("4")));
    }

    /// A WIR that names no site group gets what every SDR of its head agrees on; the file filter's view is what every SDR agrees on.
    #[test]
    fn sdr_equipment_without_a_site_group_is_what_the_heads_sdrs_share() {
        let text = format!("{}{}SDR:1|1|1|PRB|P-1|PC|C-1\nSDR:1|2|2|PRB|P-1|PC|C-2\n{}{}{}{}{}{}", far(), mir_full(),
            "WIR:1||1|A\n", pir(1,1) + &prr(1,1,0,0,1,1), "WRR:1|||A|1||||1\n",
            "WIR:1|||B\n", pir(1,1) + &prr(1,1,0,0,1,1), "WRR:1|||B|1||||1\n");
        let path = tmp(&text);
        let r = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        let get = |w: usize, k: &str| r.wafers[w].fields.iter().find(|f| f.key == k).map(|f| f.value.clone());
        assert_eq!((get(0, "handlerId"), get(0, "probeCardId")), (Some("P-1".into()), Some("C-1".into())));
        assert_eq!((get(1, "handlerId"), get(1, "probeCardId"), get(1, "siteGroup")), (Some("P-1".into()), None, None));
        let meta = parse_atdf_file_meta(text.as_bytes()).unwrap();
        let lot = |k: &str| meta.lot_meta.fields.iter().find(|f| f.key == k).map(|f| f.value.clone());
        assert_eq!((lot("handlerId"), lot("probeCardId")), (Some("P-1".into()), None));
    }

    #[test]
    fn hot_path_values_bins_and_site_preserved() {
        // Guards the positional/packed-key fast path: test values, bins and per-die
        // site_num must survive across multiple sites in one batch.
        let inner = pir(1,2) + &pir(1,3)
            + &ptr_rec("1000", 1, 2, 1.5, 0.0, 5.0, "leak", "nA")
            + &ptr_rec("1000", 1, 3, 2.5, 0.0, 5.0, "leak", "nA")
            + &ftr_rec("2000", 1, 2, true)
            + &prr(1, 2, 0, 0, 1, 1)
            + &prr(1, 3, 1, 0, 2, 2);
        let text = one_wafer("W01", &inner);
        let path = tmp(&text);
        let r = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        let dies = &r.wafers[0].results;
        assert_eq!(dies.len(), 2);
        let d2 = dies.iter().find(|d| d.site_num == Some(2)).expect("site 2 die");
        let d3 = dies.iter().find(|d| d.site_num == Some(3)).expect("site 3 die");
        // Each site's value landed on the right die (packed key disambiguates sites).
        assert_eq!(d2.test_values.get("1000"), Some(&1.5));
        assert_eq!(d2.test_pass.get("2000"), Some(&true)); // FTR pass → verdict channel
        assert!(!d2.test_values.contains_key("2000"));
        assert_eq!(d3.test_values.get("1000"), Some(&2.5));
        assert_eq!(d2.hbin, Some(1));
        assert_eq!(d3.hbin, Some(2));
        // Test defs registered with limits/units from the full PTR.
        let td = r.test_defs.get("1000").expect("test 1000 def");
        assert_eq!(td.name, "leak");
        assert_eq!(td.units.as_deref(), Some("nA"));
        assert_eq!(td.lo_limit, Some(0.0));
        assert_eq!(td.hi_limit, Some(5.0));
    }

    #[test]
    fn part_good_fail_counts_from_wrr() {
        let inner = pir(1,1) + &prr(1,1,0,0,1,1);
        let text = format!("{}{}{}{}", far(), mir_full(), wir("W1"), inner) + &wrr("W1", 10, 7);
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers[0].part_count, Some(10));
        assert_eq!(result.wafers[0].good_count, Some(7));
        assert_eq!(result.wafers[0].fail_count, Some(3));
    }

    #[test]
    fn wafer_flushed_without_wrr() {
        let text = format!("{}{}{}{}",
            far(), mir_full(), wir("W1"), pir(1,1)) + &prr(1,1,0,0,1,1);
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers.len(), 1);
        assert_eq!(result.wafers[0].results.len(), 1);
    }

    #[test]
    fn no_wafers_for_empty_file() {
        let text = format!("{}{}", far(), mir_full());
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert!(result.wafers.is_empty());
    }

    #[test]
    fn die_coordinates_and_bins() {
        let inner = pir(1,1) + &prr(1,1,3,7,2,5);
        let path = tmp(&one_wafer("W1", &inner));
        let die = &parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap().wafers[0].results[0];
        assert_eq!(die.x, Some(3));
        assert_eq!(die.y, Some(7));
        assert_eq!(die.hbin, Some(2));
        assert_eq!(die.sbin, Some(5));
    }

    #[test]
    fn negative_coordinates() {
        let inner = pir(1,1) + &prr(1,1,-4,-9,1,1);
        let path = tmp(&one_wafer("W1", &inner));
        let die = &parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap().wafers[0].results[0];
        assert_eq!(die.x, Some(-4));
        assert_eq!(die.y, Some(-9));
    }

    #[test]
    fn die_with_missing_coords_is_kept_not_dropped() {
        let inner = pir(1,1) + "PRR:1|1|1|4|P|1|1||\n";
        let text = format!("{}{}{}{}{}", far(), mir_full(), wir("W1"), inner, wrr("W1", 0, 0));
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        let dies = &result.wafers[0].results;
        assert_eq!(dies.len(), 1, "the coordinate-less die must be kept, not dropped");
        assert_eq!(dies[0].x, None);
        assert_eq!(dies[0].y, None);
        assert_eq!(dies[0].hbin, Some(1));
        assert_eq!(dies[0].sbin, Some(1));
        assert_eq!(dies[0].die_index, Some(0));
    }

    #[test]
    fn multiple_dies_on_one_wafer() {
        let inner: String = (0..4).map(|i| pir(1,1) + &prr(1,1,i,i,1,1)).collect();
        let path = tmp(&one_wafer("W1", &inner));
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers[0].results.len(), 4);
    }

    #[test]
    fn ptr_test_value_and_def() {
        let inner = pir(1,1)
            + &ptr_rec("100", 1, 1, 1.23, 0.0, 2.0, "Vt", "mV")
            + &prr(1,1,0,0,1,1);
        let path = tmp(&one_wafer("W1", &inner));
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        let die = &result.wafers[0].results[0];
        let v = *die.test_values.get("100").unwrap();
        assert!((v - 1.23).abs() < 1e-9);
        let def = result.test_defs.get("100").unwrap();
        assert_eq!(def.name, "Vt");
        assert_eq!(def.test_type, "P");
        assert_eq!(def.lo_limit, Some(0.0));
        assert_eq!(def.hi_limit, Some(2.0));
        assert_eq!(def.units.as_deref(), Some("mV"));
    }

    #[test]
    fn ptr_test_def_captured_once() {
        let inner = pir(1,1) + &ptr_rec("1", 1, 1, 1.0, 0.0, 2.0, "First", "V") + &prr(1,1,0,0,1,1)
            + &pir(1,1) + &ptr_rec("1", 1, 1, 1.5, 10.0, 20.0, "Second", "V") + &prr(1,1,1,0,1,1);
        let path = tmp(&one_wafer("W1", &inner));
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        let def = result.test_defs.get("1").unwrap();
        assert_eq!(def.name, "First");
        assert_eq!(def.lo_limit, Some(0.0));
    }

    #[test]
    fn multiple_ptr_values_per_die() {
        let inner = pir(1,1)
            + &ptr_rec("1", 1, 1, 1.0, 0.0, 2.0, "A", "V")
            + &ptr_rec("2", 1, 1, 3.5, 0.0, 5.0, "B", "V")
            + &prr(1,1,0,0,1,1);
        let path = tmp(&one_wafer("W1", &inner));
        let die = &parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap().wafers[0].results[0];
        assert!((die.test_values["1"] - 1.0).abs() < 1e-9);
        assert!((die.test_values["2"] - 3.5).abs() < 1e-9);
    }

    #[test]
    fn ftr_verdict_goes_to_test_pass_not_values() {
        let inner = pir(1,1) + &ftr_rec("200", 1, 1, true)  + &prr(1,1,0,0,1,1)
            + &pir(1,1) + &ftr_rec("200", 1, 1, false) + &prr(1,1,1,0,2,2);
        let path = tmp(&one_wafer("W1", &inner));
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers[0].results[0].test_pass["200"], true);
        assert_eq!(result.wafers[0].results[1].test_pass["200"], false);
        // Functional outcomes are verdicts, never fabricated values.
        assert!(!result.wafers[0].results[0].test_values.contains_key("200"));
        assert!(!result.wafers[0].results[1].test_values.contains_key("200"));
        assert_eq!(result.test_defs["200"].test_type, "F");
    }

    #[test]
    fn multi_site_values_separated() {
        let inner = pir(1,1) + &pir(1,2)
            + &ptr_rec("1", 1, 1, 1.1, 0.0, 2.0, "T", "V")
            + &ptr_rec("1", 1, 2, 2.2, 0.0, 2.0, "T", "V")
            + &prr(1,1,0,0,1,1)
            + &prr(1,2,1,0,1,1);
        let path = tmp(&one_wafer("W1", &inner));
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        let dies = &result.wafers[0].results;
        assert_eq!(dies.len(), 2);
        let d0 = dies.iter().find(|d| d.x == Some(0)).unwrap();
        let d1 = dies.iter().find(|d| d.x == Some(1)).unwrap();
        assert!((d0.test_values["1"] - 1.1).abs() < 1e-9);
        assert!((d1.test_values["1"] - 2.2).abs() < 1e-9);
    }

    #[test]
    fn comma_delimiter_from_far() {
        let pipe_to_comma = |s: &str| s.replace('|', ",");
        let text = "FAR:A,4\n".to_string()
            + &pipe_to_comma(&mir_full())
            + &pipe_to_comma(&wir("W1"))
            + &pipe_to_comma(&pir(1,1))
            + &pipe_to_comma(&prr(1,1,9,3,1,1))
            + &pipe_to_comma(&wrr("W1", 1, 1));
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        let die = &result.wafers[0].results[0];
        assert_eq!(die.x, Some(9));
        assert_eq!(die.y, Some(3));
    }

    #[test]
    fn default_pipe_delimiter_without_far() {
        let text = mir_full()
            + &wir("W1") + &pir(1,1) + &prr(1,1,5,6,1,1) + &wrr("W1", 1, 1);
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers[0].results[0].x, Some(5));
    }

    #[test]
    fn crlf_line_endings() {
        let text = one_wafer("W1", &(pir(1,1) + &prr(1,1,1,2,1,1)))
            .replace('\n', "\r\n");
        let path = tmp(&text);
        let result = parse_atdf_sync(path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(result.wafers[0].results[0].x, Some(1));
        assert_eq!(result.wafers[0].results[0].y, Some(2));
    }

    #[test]
    fn sample_file_coordinateless_mixed_wafer() {
        // Hand-written fixture (sample_data/COORDLESS-LOT-01.atdf) — one
        // wafer, 6 positioned dies + 2 with blank PRR X/Y ("no position
        // reported").
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../sample_data/COORDLESS-LOT-01.atdf");
        let result = parse_atdf_sync(path.to_string()).unwrap();
        assert_eq!(result.wafers.len(), 1);
        let dies = &result.wafers[0].results;
        assert_eq!(dies.len(), 8, "no die should be dropped");
        let positioned = dies.iter().filter(|d| d.x.is_some()).count();
        let unpositioned = dies.iter().filter(|d| d.x.is_none()).count();
        assert_eq!(positioned, 6);
        assert_eq!(unpositioned, 2);
        // Every unpositioned die still has a stable, unique die_index.
        let indices: std::collections::HashSet<_> =
            dies.iter().filter_map(|d| d.die_index).collect();
        assert_eq!(indices.len(), 2);
        // Real data survives — the whole point of keeping the die.
        assert!(dies.iter().all(|d| d.hbin.is_some()));
        assert!(dies.iter().all(|d| !d.test_values.is_empty()));
        let position_warning = result.warnings.iter()
            .any(|w| w.code == "unpositioned-dies" && w.message.contains("W01"));
        assert!(position_warning, "expected a position warning for W01: {:?}", result.warnings);
    }

    #[test]
    fn sample_file_multi_wafer() {
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../sample_data/CLUST-LOT-03_S1.atdf");
        let result = parse_atdf_sync(path.to_string()).unwrap();
        assert!(result.wafers.len() > 1, "expected multiple wafers");
        assert!(result.meta.get("lotId").is_some(), "expected lot ID");
        for w in &result.wafers {
            assert!(!w.results.is_empty(), "wafer {} has no dies", w.wafer_id);
        }
    }

    #[test]
    fn sample_file_single_wafer() {
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../sample_data/CLUST-LOT-03_W01.atdf");
        let result = parse_atdf_sync(path.to_string()).unwrap();
        assert_eq!(result.wafers.len(), 1);
        assert!(!result.test_defs.is_empty(), "expected test defs");
    }

    // ── ATDF timestamp normalisation ──────────────────────────────────────────

    #[test]
    fn atdf_time_converts_spec_format_to_iso() {
        assert_eq!(atdf_time_to_iso("14:32:05 16-AUG-2026"), "2026-08-16T14:32:05");
        assert_eq!(atdf_time_to_iso("09:00:00 01-jan-2020"), "2020-01-01T09:00:00");
        assert_eq!(atdf_time_to_iso("  23:59:59 31-DEC-1999  "), "1999-12-31T23:59:59");
    }

    #[test]
    fn atdf_time_normalisation_makes_string_compare_chronological() {
        // The bug this guards: as raw ATDF text, "23:00:00 01-JAN-2020" sorts
        // AFTER "09:00:00 31-DEC-2026" because the hour leads the string.
        let early = atdf_time_to_iso("23:00:00 01-JAN-2020");
        let late = atdf_time_to_iso("09:00:00 31-DEC-2026");
        assert!(early < late, "{early} should compare before {late}");
        assert!("23:00:00 01-JAN-2020" > "09:00:00 31-DEC-2026", "raw form sorts wrongly");
    }

    #[test]
    fn atdf_time_passes_through_unrecognised_values() {
        // Our own generators write a bare "0"; vendors may use anything.
        assert_eq!(atdf_time_to_iso("0"), "0");
        assert_eq!(atdf_time_to_iso(""), "");
        assert_eq!(atdf_time_to_iso("not a time"), "not a time");
        assert_eq!(atdf_time_to_iso("25:00:00 16-AUG-2026"), "25:00:00 16-AUG-2026");
        assert_eq!(atdf_time_to_iso("14:32:05 16-XXX-2026"), "14:32:05 16-XXX-2026");
        assert_eq!(atdf_time_to_iso("14:32 16-AUG-2026"), "14:32 16-AUG-2026");
    }

    #[test]
    fn file_meta_picks_earliest_and_latest_across_wafers() {
        // Three wafers, deliberately out of order and crossing a day boundary
        // so an hour-of-day comparison would pick the wrong pair.
        let text = format!(
            "{}{}\
             WIR:1|09:00:00 02-FEB-2026|1|W01\nWRR:1|10:00:00 02-FEB-2026|1|W01|1||0|1\n\
             WIR:1|23:00:00 01-FEB-2026|1|W02\nWRR:1|23:30:00 01-FEB-2026|1|W02|1||0|1\n\
             WIR:1|11:00:00 03-FEB-2026|1|W03\nWRR:1|12:00:00 03-FEB-2026|1|W03|1||0|1\n",
            far(), mir_full(),
        );
        let meta = parse_atdf_file_meta(text.as_bytes()).unwrap();
        assert_eq!(meta.wafer_count, 3);
        assert_eq!(meta.earliest_start.as_deref(), Some("2026-02-01T23:00:00"));
        assert_eq!(meta.latest_finish.as_deref(), Some("2026-02-03T12:00:00"));
    }

    // ── File-meta fast scan: consistency against the full parse (ATDF twin of
    // parse_stdf.rs's own file_meta tests) ──────────────────────────────────

    #[test]
    fn file_meta_lot_fields_and_wafer_count_match_full_parse() {
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../sample_data/CLUST-LOT-03_S1.atdf");
        let bytes = std::fs::read(path).unwrap();
        let meta = parse_atdf_file_meta(&bytes).unwrap();
        let full = parse_atdf_from_bytes(&bytes).unwrap();
        assert_eq!(meta.lot_meta.get("lotId"), full.meta.get("lotId"));
        assert_eq!(meta.wafer_count as usize, full.wafers.len());
        assert!(full.wafers.len() > 1, "expected multiple wafers");
    }

    #[test]
    fn file_meta_wafer_count_matches_full_parse_for_coordinate_less_lot() {
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../sample_data/COORDLESS-LOT-01.atdf");
        let bytes = std::fs::read(path).unwrap();
        let meta = parse_atdf_file_meta(&bytes).unwrap();
        let full = parse_atdf_from_bytes(&bytes).unwrap();
        assert_eq!(meta.wafer_count as usize, full.wafers.len());
    }

    #[test]
    fn file_meta_single_wafer() {
        let path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../sample_data/CLUST-LOT-03_W01.atdf");
        let bytes = std::fs::read(path).unwrap();
        let meta = parse_atdf_file_meta(&bytes).unwrap();
        assert_eq!(meta.wafer_count, 1);
        assert!(meta.lot_meta.get("lotId").is_some());
    }

    fn gz_of(src: &str) -> std::path::PathBuf {
        use std::io::Write;
        let bytes = std::fs::read(src).unwrap();
        let mut f = tempfile::Builder::new().suffix(".atdf.gz").tempfile().unwrap();
        let mut enc = flate2::write::GzEncoder::new(&mut f, flate2::Compression::default());
        enc.write_all(&bytes).unwrap();
        enc.finish().unwrap();
        f.into_temp_path().keep().unwrap()
    }

    #[test]
    fn gz_parsed_same_as_plain() {
        let plain_path = concat!(env!("CARGO_MANIFEST_DIR"), "/../../sample_data/CLUST-LOT-03_S1.atdf");
        let plain   = parse_atdf_sync(plain_path.to_string()).unwrap();
        let gz_path = gz_of(plain_path);
        let gz      = parse_atdf_sync(gz_path.to_str().unwrap().to_string()).unwrap();
        assert_eq!(gz.wafers.len(), plain.wafers.len());
        assert_eq!(gz.meta.get("lotId"), plain.meta.get("lotId"));
        let plain_dies: usize = plain.wafers.iter().map(|w| w.results.len()).sum();
        let gz_dies:    usize = gz.wafers.iter().map(|w| w.results.len()).sum();
        assert_eq!(gz_dies, plain_dies);
    }

    /// The filtered parse reads gzip and bzip2 bytes as the plain file, like
    /// every other bytes entry point (see `maybe_decompress`).
    #[test]
    fn filtered_bytes_read_gzip_and_bzip2() {
        use std::io::Write;
        let raw = std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/../../sample_data/CLUST-LOT-03_S1.atdf")).unwrap();
        let selected: std::collections::HashSet<u32> = parse_atdf_test_names(&raw).unwrap()
            .test_defs.keys().filter_map(|k| k.parse().ok()).collect();
        let dies = |p: &ParsedStdf| p.wafers.iter().map(|w| w.results.len()).sum::<usize>();
        let plain = dies(&parse_atdf_from_bytes_filtered(&raw, &selected).unwrap());
        let mut gz = flate2::write::GzEncoder::new(Vec::new(), flate2::Compression::fast());
        gz.write_all(&raw).unwrap();
        let mut bz = bzip2::write::BzEncoder::new(Vec::new(), bzip2::Compression::fast());
        bz.write_all(&raw).unwrap();
        for packed in [gz.finish().unwrap(), bz.finish().unwrap()] {
            assert_eq!(dies(&parse_atdf_from_bytes_filtered(&packed, &selected).unwrap()), plain);
        }
    }

    // Run with: cargo test --manifest-path packages/parsers/Cargo.toml --features bench --release -- --nocapture bench_parse_atdf
    #[cfg(feature = "bench")]
    #[test]
    fn bench_parse_atdf() {
        let path = crate::bench_fixtures::fixture("bench.atdf");
        let bytes = match std::fs::read(&path) {
            Ok(b) => b,
            Err(_) => { eprintln!("SKIP: {} not found — run scripts/generate_atdf_bench.py", path.display()); return; }
        };
        let file_mb = bytes.len() as f64 / 1_048_576.0;

        let _ = parse_atdf_from_bytes(&bytes).unwrap(); // warm
        let t = std::time::Instant::now();
        let result = parse_atdf_from_bytes(&bytes).unwrap();
        let ms = t.elapsed().as_millis();
        let dies: usize = result.wafers.iter().map(|w| w.results.len()).sum();
        println!(
            "\n=== bench_parse_atdf ({file_mb:.1} MB) ===\n\
             wafers: {}\ndies:   {dies}\ntests:  {}\ntotal:  {ms} ms\nthroughput: {:.0} MB/s",
            result.wafers.len(), result.test_defs.len(),
            file_mb / (ms as f64 / 1000.0).max(0.001),
        );
    }

    /// Part tracking and record-count checks, as for STDF.
    mod part_integrity {
        use super::super::*;

        const HEAD: &str = "FAR:A|4|2|S\nMIR:L1|CHIP|prog|node|TST|8:00:00 1-JAN-2020|8:05:00 1-JAN-2020|op|P|1\nWIR:1|8:05:00 1-JAN-2020|1|W1\n";
        fn doc(body: &str, wrr_parts: u32) -> String {
            format!("{HEAD}{body}WRR:1|8:09:00 1-JAN-2020|{wrr_parts}|W1|1\nMRR:8:10:00 1-JAN-2020\n")
        }
        fn has(r: &ParsedStdf, code: &str) -> bool { r.warnings.iter().any(|w| w.code == code) }
        const DIE1: &str = "PIR:1|1\nPTR:1001|1|1|1.5|P||t\nPTR:2002|1|1|7|P||t2\nPRR:1|1|1|1|P|1|1|3|4\n";

        #[test]
        fn a_clean_lot_raises_nothing() {
            let r = parse_atdf_from_bytes(doc(&format!("{DIE1}PIR:1|1\nPTR:1001|1|1|2|P||t\nPRR:1|1|2|1|P|1|1|4|4\n"), 2).as_bytes()).unwrap();
            assert!(r.warnings.is_empty(), "{:?}", r.warnings.iter().map(|w| w.code).collect::<Vec<_>>());
        }

        #[test]
        fn a_prr_with_no_pir_and_a_pir_with_no_prr_are_reported() {
            let no_pir = doc(&format!("{DIE1}PTR:1001|1|1|2|P||t\nPRR:1|1|2|1|P|1|1|4|4\n"), 2);
            let r = parse_atdf_from_bytes(no_pir.as_bytes()).unwrap();
            assert_eq!(r.wafers[0].results[1].test_values.len(), 0);
            assert!(has(&r, "parts-incomplete"));
            let no_prr = doc(&format!("{DIE1}PIR:1|1\nPTR:1001|1|1|2|P||t\n"), 2);
            let r = parse_atdf_from_bytes(no_prr.as_bytes()).unwrap();
            assert_eq!(r.wafers[0].results.len(), 1);
            assert!(has(&r, "parts-incomplete") && has(&r, "part-count-mismatch"));
        }

        #[test]
        fn every_kind_of_result_outside_a_part_is_reported() {
            for stray in ["PTR:1001|1|1|2|P||t", "PTR:1001|1|1||F||t", "FTR:3003|1|1|F"] {
                let r = parse_atdf_from_bytes(doc(&format!("{DIE1}{stray}\n"), 1).as_bytes()).unwrap();
                assert!(has(&r, "parts-incomplete"), "{stray}");
            }
        }

        #[test]
        fn a_summary_pcr_a_second_far_and_an_abnormal_end_are_reported() {
            let r = parse_atdf_from_bytes(doc(&format!("{DIE1}PCR:||5|0|0|1\n"), 1).as_bytes()).unwrap();
            assert!(has(&r, "part-count-mismatch"));
            let r = parse_atdf_from_bytes(doc(&format!("{DIE1}PCR:||1|0|0|1\n"), 1).as_bytes()).unwrap();
            assert!(!has(&r, "part-count-mismatch"));
            let twice = format!("{}{}", doc(DIE1, 1), doc(DIE1, 1));
            let r = parse_atdf_from_bytes(twice.as_bytes()).unwrap();
            assert!(has(&r, "far-repeated") && has(&r, "wafer-repeated"));
            let aborted = "PIR:1|1\nPRR:1|1|1|1|P|1|1|3|4||Y\n";
            let r = parse_atdf_from_bytes(doc(aborted, 1).as_bytes()).unwrap();
            assert!(has(&r, "part-ended-abnormally"));
        }

        #[test]
        fn a_time_that_does_not_convert_is_reported_and_a_text_result_is_counted() {
            let bad = doc(DIE1, 1).replace("8:00:00 1-JAN-2020", "8:00:00 1-FOO-2020");
            let r = parse_atdf_from_bytes(bad.as_bytes()).unwrap();
            assert!(has(&r, "time-invalid"));
            let ok = parse_atdf_from_bytes(doc(DIE1, 1).as_bytes()).unwrap();
            assert!(!has(&ok, "time-invalid"));
            let text = doc(&DIE1.replace("|1.5|", "|abc|"), 1);
            let r = parse_atdf_from_bytes(text.as_bytes()).unwrap();
            assert!(has(&r, "result-unusable"));
        }
    }
}
