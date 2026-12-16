use serde::Serialize;
use std::collections::HashMap;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
    pub test_defs: HashMap<String, TestDef>,
    pub die_count: u32,
}

/// Fast, MIR/SDR/WIR/WRR-only scan result for the file-filter table — deliberately
/// NOT a full parse (no PTR/FTR/PIR/PRR walk), so this stays cheap on a large batch
/// of files picked at once. `lot_meta` mirrors the same lot-level fields a full
/// parse would produce (from `mir_fields`); `earliest_start`/`latest_finish` and
/// `wafer_count` are aggregated across every WIR/WRR pair seen, since a file-filter
/// row is one row per FILE, not per wafer.
#[derive(Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct FileMeta {
    pub lot_meta: LotMeta,
    pub wafer_count: u32,
    /// Earliest WIR START_T seen. `None` if the file has no WIR records (e.g.
    /// a single-wafer STDF with no wafer-level records at all).
    ///
    /// Normally fixed-width ISO 8601 — STDF converts from its epoch field via
    /// `epoch_to_iso`, ATDF from its `HH:MM:SS DD-MMM-YYYY` text via
    /// `atdf_time_to_iso` — which is what makes "earliest" a plain string
    /// compare. An ATDF value in some other convention passes through
    /// unrecognised rather than being dropped, so this is not *guaranteed*
    /// ISO; treat it as display text unless you have parsed it.
    pub earliest_start: Option<String>,
    /// Latest WRR FINISH_T seen, same format and caveat as `earliest_start`.
    /// `None` if no wafer completed (no WRR seen) — a still-running or
    /// truncated file.
    pub latest_finish: Option<String>,
    /// Total distinct site numbers across every SDR seen.
    pub site_count: Option<u32>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct DieResult {
    /// Die grid X position. `None` (together with `y`) means this die has no
    /// reported spatial position at all — it still carries real measured
    /// data and counts toward every non-spatial stat downstream, but is
    /// never placed on a wafer map. A die is either fully positioned (both
    /// `x` and `y` `Some`) or fully unpositioned (both `None`) — never half;
    /// see wmap's `buildWaferMap`, which rejects that state.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub x: Option<i32>,
    /// Die grid Y position. See `x`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub y: Option<i32>,
    /// Per-wafer ordinal (PRR/row encounter order), populated only when `x`/`y`
    /// are both `None` — gives the frontend/wmap a stable identity to key an
    /// unpositioned die by (`unpositioned_<die_index>`) without relying on
    /// array position surviving filters/sorts downstream.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub die_index: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hbin: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sbin: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub site_num: Option<u32>,
    /// STDF/ATDF PART_ID — text, up to 255 characters. Data about the part, not
    /// an identifier: a die's identity is its position (or `die_index`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub part_id: Option<String>,
    /// Set when the tester marked this record as replacing an earlier one
    /// (STDF PRR `PART_FLG` bit 0/1; ATDF retest code `I`/`C`): `"partId"` = the
    /// earlier record with the same part ID, `"position"` = the same X/Y.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub supersedes: Option<&'static str>,
    /// Measured values, keyed by test number. Serialises as an object keyed by
    /// the test number as a string, `{"1050":0.42}` (see [`TestMap`]).
    #[serde(skip_serializing_if = "TestMap::is_empty")]
    pub test_values: TestMap<f64>,
    /// Recorded per-test pass/fail verdicts (true = pass), keyed like
    /// `test_values`. Functional (FTR) outcomes live here ONLY — they have no
    /// measured value; parametric (PTR) tests get an entry when the tester
    /// recorded a valid pass/fail indication (STDF TEST_FLG bit 6 clear).
    /// Empty map serialises to nothing, so parametric-only files are unchanged.
    #[serde(skip_serializing_if = "TestMap::is_empty")]
    pub test_pass: TestMap<bool>,
}

/// A die's test values or verdicts, keyed by test number: a list of
/// `(test number, value)` pairs, not a hash map.
///
/// A die holds a few dozen of these, and it is the one structure the parser
/// keeps per test value, so its size is the parser's size: at 16 bytes a value
/// against ~80 for the `HashMap<Arc<str>, f64>` it replaces, which is what set
/// the browser build's limit (WebAssembly's 4 GB held ~50M values). A lookup is
/// a scan, which at this size is as fast as hashing.
///
/// Serialises exactly as that map did, an object keyed by the test number as a
/// string (`{"1050":0.42}`): `serde_wasm_bindgen` rejects non-string keys.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct TestMap<V> {
    entries: Vec<(u32, V)>,
}

/// What a `TestMap` can be looked up by: a test number, or its text form.
pub trait TestKey {
    fn test_num(&self) -> Option<u32>;
}
impl TestKey for u32 { fn test_num(&self) -> Option<u32> { Some(*self) } }
impl TestKey for &u32 { fn test_num(&self) -> Option<u32> { Some(**self) } }
impl TestKey for str { fn test_num(&self) -> Option<u32> { self.parse().ok() } }
impl TestKey for &str { fn test_num(&self) -> Option<u32> { self.parse().ok() } }
impl TestKey for String { fn test_num(&self) -> Option<u32> { self.parse().ok() } }
impl TestKey for std::sync::Arc<str> { fn test_num(&self) -> Option<u32> { self.parse().ok() } }

impl<V: Copy> TestMap<V> {
    pub fn new() -> Self { Self { entries: Vec::new() } }
    pub fn with_capacity(n: usize) -> Self { Self { entries: Vec::with_capacity(n) } }
    /// From pairs whose test numbers are distinct (a wide row: one per column).
    pub fn from_distinct(entries: Vec<(u32, V)>) -> Self { Self { entries } }
    /// Adds or replaces the entry for `test`.
    pub fn insert(&mut self, test: impl TestKey, v: V) {
        let Some(t) = test.test_num() else { return };
        match self.entries.iter_mut().find(|e| e.0 == t) {
            Some(e) => e.1 = v,
            None => self.entries.push((t, v)),
        }
    }
    /// Adds an entry the caller knows is not present yet: no scan.
    pub fn push_new(&mut self, test: u32, v: V) { self.entries.push((test, v)); }
    pub fn get<K: TestKey + ?Sized>(&self, test: &K) -> Option<&V> {
        let t = test.test_num()?;
        self.entries.iter().find(|e| e.0 == t).map(|e| &e.1)
    }
    pub fn contains_key<K: TestKey + ?Sized>(&self, test: &K) -> bool { self.get(test).is_some() }
    pub fn is_empty(&self) -> bool { self.entries.is_empty() }
    pub fn len(&self) -> usize { self.entries.len() }
    /// `(test number, value)`, in insertion order.
    pub fn iter(&self) -> impl Iterator<Item = (u32, V)> + '_ { self.entries.iter().copied() }
    pub fn keys(&self) -> impl Iterator<Item = u32> + '_ { self.entries.iter().map(|e| e.0) }
}

impl<V: Copy> std::ops::Index<&str> for TestMap<V> {
    type Output = V;
    fn index(&self, test: &str) -> &V { self.get(test).unwrap_or_else(|| panic!("no test {test}")) }
}

impl<V: Serialize> Serialize for TestMap<V> {
    fn serialize<S: serde::Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        use serde::ser::SerializeMap;
        let mut m = s.serialize_map(Some(self.entries.len()))?;
        for (t, v) in &self.entries { m.serialize_entry(&t.to_string(), v)?; }
        m.end()
    }
}

#[derive(Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct TestDef {
    pub name: String,
    pub test_type: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lo_limit: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hi_limit: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub units: Option<String>,
    /// Specification limits (STDF PTR `LO_SPEC`/`HI_SPEC`), distinct from the
    /// test limits above: what process capability is judged against.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lo_spec: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hi_spec: Option<f64>,
    /// Validity limits: the range a real measurement lies in. A value outside it
    /// is a tester clamp, not a reading. Only CSV/JSON/Parquet files carry them
    /// (STDF and ATDF have no field for them); a third kind beside the test and
    /// spec limits, never read as either.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lo_valid: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hi_valid: Option<f64>,
    /// `Some(false)` when a result equal to the low test limit FAILS (STDF
    /// `PARM_FLG` bit 6 clear, ATDF Limit Compare `L`). `None` = it passes.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lo_limit_inclusive: Option<bool>,
    /// The same for the high test limit (STDF `PARM_FLG` bit 7, ATDF `H`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hi_limit_inclusive: Option<bool>,
    /// Position to display this test in, independent of its (possibly
    /// hashed, see `test_identity`) number — CSV/JSON wide format sets this to
    /// the column's position, long format to first-encounter-in-file order.
    /// `None` for STDF/ATDF, where the real test number IS a meaningful order
    /// and the frontend falls back to sorting by number when this is absent.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub order: Option<u32>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WaferData {
    pub wafer_id: String,
    /// `wafer_id` is a placeholder (`W1`, `W2`…): the file gave this wafer no ID.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub wafer_id_placeholder: bool,
    pub results: Vec<DieResult>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub part_count: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub good_count: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fail_count: Option<u32>,
    /// Per-wafer metadata: every non-empty field from this wafer's records
    /// (STDF/ATDF WIR/WRR). Empty for formats without wafer-level records.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub fields: Vec<MetaField>,
}

/// A non-fatal advisory from a parse, in the shape a host can act on: a stable
/// `code` to branch on, prose to display, and how much it matters.
///
/// `warnings` used to be `Vec<String>`. A host that wanted to treat "we
/// fabricated soft bins" differently from "this file holds two lots" had no
/// option but to match on the prose, which meant rewording a message silently
/// broke it — so in practice nothing branched and every advisory was logged
/// identically, including the ones saying a number on screen is not what the
/// file says. wmap made the same change for the same reason in its 0.22.0
/// (`stats.warnings`: `string[]` -> `WaferWarning[]`); this is that shape.
///
/// **Branch on `code`, never on `message`.** Codes are API and change only with
/// a major version; messages are prose and may be reworded at any time.
#[derive(Serialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ParserWarning {
    /// Stable kebab-case identifier — see the constructors below for the full set.
    pub code: &'static str,
    /// Human-readable prose. Display this; do not parse it.
    pub message: String,
    /// `"error"` means a number or a plot built from this parse can mislead,
    /// because data was dropped or a value was substituted. `"warning"` means
    /// the parse applied a documented rule or interpretation — one the caller may
    /// want to change, or the spec's own rule for leaving out values the tester
    /// flagged — and the result means what the file says. Nothing here is fatal: a `ParsedStdf`
    /// carrying warnings is still a successful parse.
    pub severity: &'static str,
}

impl ParserWarning {
    fn warning(code: &'static str, message: String) -> Self {
        Self { code, message, severity: "warning" }
    }
    fn error(code: &'static str, message: String) -> Self {
        Self { code, message, severity: "error" }
    }
}

/// Shared across every parser: one warning per wafer that has at least one
/// die with no reported X/Y position, naming how many. Kept as a single
/// implementation so the message never drifts between formats — call this
/// once per wafer after all its dies are collected.
///
/// `error`, not `warning`: these dies hold real measured data but cannot be
/// placed, so a die count or yield taken from the wafer map is not the die count
/// or yield of the file.
pub fn position_warnings(wafers: &[WaferData]) -> Vec<ParserWarning> {
    wafers.iter().filter_map(|w| {
        let total = w.results.len();
        let unpositioned = w.results.iter().filter(|d| d.x.is_none()).count();
        if unpositioned == 0 {
            None
        } else {
            Some(ParserWarning::error("unpositioned-dies", format!(
                "Wafer {}: {unpositioned} of {total} die(s) have no reported X/Y position",
                w.wafer_id,
            )))
        }
    }).collect()
}

/// Checks that need the finished wafers (after lot fields are placed): the
/// tester's own part counts against the dies read, a wafer that appears twice
/// unchanged, and dies sharing a position with no retest flag. `summary_parts`
/// is the sum of PART_CNT over the PCRs that cover all heads, if the file has any.
pub fn consistency_warnings(wafers: &[WaferData], summary_parts: Option<u64>) -> Vec<ParserWarning> {
    let mut out = vec![];
    for w in wafers {
        if let Some(p) = w.part_count {
            if p as usize != w.results.len() {
                out.push(ParserWarning::warning("part-count-mismatch", format!(
                    "Wafer {}: the tester recorded {p} part(s) but the file holds {} part result(s). One of the two is wrong; the dies shown are the ones in the file.",
                    w.wafer_id, w.results.len()
                )));
            }
        }
    }
    if let Some(p) = summary_parts {
        let dies: u64 = wafers.iter().map(|w| w.results.len() as u64).sum();
        if p != dies {
            out.push(ParserWarning::warning("part-count-mismatch", format!(
                "The lot summary (PCR) recorded {p} part(s) but the file holds {dies} part result(s). One of the two is wrong; the dies shown are the ones in the file."
            )));
        }
    }
    let mut repeated = 0;
    for (i, w) in wafers.iter().enumerate() {
        if !w.wafer_id_placeholder && wafers[..i].iter().any(|v| {
            v.wafer_id == w.wafer_id && !v.wafer_id_placeholder && v.fields == w.fields
                && v.results.len() == w.results.len() && v.part_count == w.part_count
        }) { repeated += 1; }
    }
    if repeated > 0 {
        out.push(ParserWarning::error("wafer-repeated", format!(
            "{repeated} wafer(s) appear more than once with the same ID and the same details, as if a file were joined to a copy of itself. Their dies are counted each time.",
        )));
    }
    let mut shared = 0usize;
    for w in wafers {
        let mut seen = std::collections::HashSet::new();
        for d in &w.results {
            if let (Some(x), Some(y)) = (d.x, d.y) {
                if !seen.insert((x, y)) && d.supersedes.is_none() { shared += 1; }
            }
        }
    }
    if shared > 0 {
        out.push(ParserWarning::warning("positions-repeated", format!(
            "{shared} die(s) share a position with an earlier die on the same wafer and are not marked as retests.",
        )));
    }
    out
}

// ── STDF V4 legal values and missing-value flags ────────────────────────────
//
// The one copy of these rules, used by the STDF and ATDF parsers alike (ATDF is
// STDF as text and carries the same values). From the STDF V4 spec:
//   PRR HARD_BIN  required; legal values 0 to 32767.
//   PRR SOFT_BIN  optional; legal values 0 to 32767; missing = 65535.
//   PRR X_COORD, Y_COORD  optional; legal values -32767 to 32767; missing = -32768.
//   HBR HBIN_NUM, SBR SBIN_NUM  required; legal values 0 to 32767.
// An optional field may be left off the end of a record, and is then missing.
//
// A value outside these rules becomes missing and is counted in a warning. It is
// never replaced — not by 0, not by the other bin — because a substituted bin
// silently changes yield.

pub const BIN_MAX: i64 = 32_767;
pub const SOFT_BIN_MISSING: i64 = 65_535;
pub const COORD_MAX: i64 = 32_767;
pub const COORD_MISSING: i64 = -32_768;
/// PIR/PRR SITE_NUM is U*1.
pub const SITE_MAX: i64 = 255;

/// A numeric field as read from a record, before the spec's rules are applied.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum RawField {
    /// Not in the record (binary: off the end; ATDF: empty).
    Absent,
    Value(i64),
    /// Present but not an integer (ATDF text only).
    Unreadable,
}

impl RawField {
    pub fn from_text(s: &str) -> Self {
        let t = s.trim();
        if t.is_empty() { return RawField::Absent; }
        t.parse::<i64>().map_or(RawField::Unreadable, RawField::Value)
    }

    pub fn from_opt<T: Into<i64>>(v: Option<T>) -> Self {
        v.map_or(RawField::Absent, |v| RawField::Value(v.into()))
    }
}

/// Test definitions built as the records arrive, for both STDF and ATDF.
/// Summary records are often missing from real files, so nothing waits for them:
/// - the first PTR/FTR (MPR) for a test number defines it: name from its
///   `TEST_TXT`, type, limits and units; a later record never renames it;
/// - a later record may supply limits or units the definition lacks;
/// - a TSR's non-empty `TEST_NAM` overwrites the name, wherever the TSR sits.
///
/// A test with no name anywhere keeps an empty name; the host shows its number.
#[derive(Default)]
pub struct TestDefBuilder {
    defs: HashMap<String, TestDef>,
    tsr_names: HashMap<String, String>,
}

impl TestDefBuilder {
    pub fn contains(&self, key: &str) -> bool { self.defs.contains_key(key) }

    /// Defines a test from its first record. Returns `false`, changing nothing,
    /// when it is already defined.
    pub fn define(&mut self, key: &str, def: TestDef) -> bool {
        if self.defs.contains_key(key) { return false; }
        self.defs.insert(key.to_string(), def);
        true
    }

    /// Limits or units from a later record, used only where the definition has none.
    pub fn fill(&mut self, key: &str, lo: Option<f64>, hi: Option<f64>, units: Option<String>,
                lo_spec: Option<f64>, hi_spec: Option<f64>) {
        if let Some(def) = self.defs.get_mut(key) {
            if def.lo_limit.is_none() { def.lo_limit = lo; }
            if def.hi_limit.is_none() { def.hi_limit = hi; }
            if def.units.is_none() { def.units = units; }
            if def.lo_spec.is_none() { def.lo_spec = lo_spec; }
            if def.hi_spec.is_none() { def.hi_spec = hi_spec; }
        }
    }

    pub fn tsr_name(&mut self, key: &str, name: &str) {
        let name = name.trim();
        if !name.is_empty() {
            self.tsr_names.insert(key.to_string(), name.to_string());
        }
    }

    pub fn finish(mut self) -> HashMap<String, TestDef> {
        for (key, name) in self.tsr_names {
            if let Some(def) = self.defs.get_mut(&key) { def.name = name; }
        }
        self.defs
    }
}

/// PRR `PART_FLG` bits 0/1: which earlier record this one supersedes. The spec
/// allows either bit but not both; both set is contradictory and ignored.
pub fn supersedes_from_part_flg(part_flg: u8) -> Option<&'static str> {
    match part_flg & 0x03 {
        0x01 => Some("partId"),
        0x02 => Some("position"),
        _ => None,
    }
}

/// A PART_ID as text, trimmed; blank is none.
pub fn part_id_text(raw: &str) -> Option<String> {
    let t = raw.trim();
    (!t.is_empty()).then(|| t.to_string())
}

/// What the tester says about one test execution's result. STDF V4 (PTR): RESULT
/// "is considered useful only if" TEST_FLG bits 0–5 (alarm, result invalid,
/// unreliable, timeout, not executed, aborted) and PARM_FLG bits 0–2 (scale,
/// drift, oscillation error) are all 0. ATDF carries the same flags as letters.
#[derive(Clone, Copy, Default, Debug, PartialEq)]
pub struct ResultFlags {
    /// TEST_FLG bit 4 / ATDF `N`: no result and no verdict.
    pub not_executed: bool,
    /// Any flag that makes the measured value unusable.
    pub unusable: bool,
}

impl ResultFlags {
    pub fn from_stdf(test_flg: u8, parm_flg: u8) -> Self {
        Self {
            not_executed: test_flg & 0x10 != 0,
            unusable: test_flg & 0x3F != 0 || parm_flg & 0x07 != 0,
        }
    }

    /// ATDF "Alarm Flags": `A` alarm, `U` unreliable, `T` timeout, `N` not
    /// executed, `X` aborted (TEST_FLG), `S` scale, `D` drift, `O` oscillation
    /// (PARM_FLG). `H`/`L` only say which limit a value is beyond, so they do not
    /// make it unusable.
    pub fn from_atdf(alarm_flags: &str) -> Self {
        let has = |c: char| alarm_flags.chars().any(|f| f.eq_ignore_ascii_case(&c));
        Self {
            not_executed: has('N'),
            unusable: ['A', 'U', 'T', 'N', 'X', 'S', 'D', 'O'].iter().any(|&c| has(c)),
        }
    }

    /// The recorded verdict, unless the test was not executed.
    pub fn verdict(self, pass: Option<bool>) -> Option<bool> {
        if self.not_executed { None } else { pass }
    }
}

fn legal_coord(v: i64) -> bool { (-COORD_MAX..=COORD_MAX).contains(&v) }
fn legal_bin(v: i64) -> bool { (0..=BIN_MAX).contains(&v) }
fn legal_site(v: i64) -> bool { (0..=SITE_MAX).contains(&v) }

/// Applies the rules above and counts every value it had to discard.
#[derive(Default, Debug)]
pub struct SpecCheck {
    hard_bin_missing: usize,
    hard_bin_invalid: usize,
    soft_bin_invalid: usize,
    bin_record_invalid: usize,
    coord_invalid: usize,
    site_invalid: usize,
    prr_malformed: usize,
    result_flagged: usize,
    result_not_finite: usize,
    mpr_not_read: usize,
    test_number_invalid: usize,
    truncated: bool,
    parts_unfinished: usize,
    parts_without_pir: usize,
    results_outside_part: usize,
    parts_aborted: usize,
    far_extra: usize,
    bytes_skipped: u64,
    time_invalid: usize,
}

impl SpecCheck {
    pub fn hard_bin(&mut self, raw: RawField) -> Option<u32> {
        match raw {
            RawField::Value(v) if legal_bin(v) => Some(v as u32),
            RawField::Absent => { self.hard_bin_missing += 1; None }
            _ => { self.hard_bin_invalid += 1; None }
        }
    }

    pub fn soft_bin(&mut self, raw: RawField) -> Option<u32> {
        match raw {
            RawField::Value(v) if legal_bin(v) => Some(v as u32),
            RawField::Absent | RawField::Value(SOFT_BIN_MISSING) => None,
            _ => { self.soft_bin_invalid += 1; None }
        }
    }

    /// HBR/SBR bin number. `None` means the record is skipped.
    pub fn bin_record(&mut self, raw: RawField) -> Option<u32> {
        match raw {
            RawField::Value(v) if legal_bin(v) => Some(v as u32),
            _ => { self.bin_record_invalid += 1; None }
        }
    }

    /// A die is positioned only when both coordinates are legal values; one
    /// missing or invalid coordinate leaves the die unpositioned, never half.
    pub fn position(&mut self, x: RawField, y: RawField) -> Option<(i32, i32)> {
        let x = self.coord(x);
        let y = self.coord(y);
        x.zip(y)
    }

    fn coord(&mut self, raw: RawField) -> Option<i32> {
        match raw {
            RawField::Value(v) if legal_coord(v) => Some(v as i32),
            RawField::Absent | RawField::Value(COORD_MISSING) => None,
            _ => { self.coord_invalid += 1; None }
        }
    }

    /// A site number from a flat source; STDF's own is U*1 and always legal.
    pub fn site(&mut self, raw: Option<i64>) -> Option<u32> {
        match raw {
            Some(v) if legal_site(v) => Some(v as u32),
            Some(_) => { self.site_invalid += 1; None }
            None => None,
        }
    }

    /// A PRR too short to hold its required fields; the die is dropped.
    pub fn prr_malformed(&mut self) { self.prr_malformed += 1; }

    /// A PIR whose PRR never came: the die has no result record and is left out.
    pub fn part_unfinished(&mut self) { self.parts_unfinished += 1; }
    /// A PRR with no open PIR: the die is kept, but it has no test results.
    pub fn part_without_pir(&mut self) { self.parts_without_pir += 1; }
    /// A PTR or FTR outside any PIR..PRR pair, so it belongs to no die.
    pub fn result_outside_part(&mut self) { self.results_outside_part += 1; }
    /// A PRR whose PART_FLG bit 2 says testing ended abnormally.
    pub fn part_aborted(&mut self) { self.parts_aborted += 1; }
    /// A FAR after the first: STDF files joined end to end.
    pub fn far_repeated(&mut self) { self.far_extra += 1; }
    /// Bytes that were not records, passed over to find the next one.
    pub fn bytes_skipped(&mut self, n: u64) { self.bytes_skipped += n; }
    /// An ATDF time that is not `H:MM:SS D-MMM-YYYY`; the field is kept as written.
    pub fn time_invalid(&mut self) { self.time_invalid += 1; }
    /// A result that is text but not a number (ATDF); counted with the non-finite ones.
    pub fn result_unreadable(&mut self) { self.result_not_finite += 1; }

    /// The file ends part-way through a record.
    pub fn file_truncated(&mut self) { self.truncated = true; }

    /// A multiple-result parametric record (MPR), which is not read yet.
    pub fn mpr_not_read(&mut self) { self.mpr_not_read += 1; }

    /// A measured value, or `None` when there is no usable one. A test that was
    /// not executed is simply absent and is not counted.
    /// A test number written as text (ATDF): a u32 in STDF V4 and ATDF, so
    /// `0012` is test 12. Anything else cannot be a test number, and the record
    /// is left out and counted.
    pub fn test_number(&mut self, text: &str) -> Option<u32> {
        let n = text.trim().parse::<u32>().ok();
        if n.is_none() { self.test_number_invalid += 1; }
        n
    }

    pub fn result(&mut self, flags: ResultFlags, value: f64) -> Option<f64> {
        if flags.not_executed { return None; }
        if flags.unusable { self.result_flagged += 1; return None; }
        if !value.is_finite() { self.result_not_finite += 1; return None; }
        Some(value)
    }

    /// `error` throughout: each one means a value was dropped.
    pub fn warnings(&self) -> Vec<ParserWarning> {
        let mut out = vec![];
        let mut bins = vec![];
        if self.hard_bin_missing > 0 {
            bins.push(format!("{} die(s) had no hard bin, which STDF requires", self.hard_bin_missing));
        }
        if self.hard_bin_invalid > 0 {
            bins.push(format!("{} die(s) had a hard bin outside 0–32767", self.hard_bin_invalid));
        }
        if self.soft_bin_invalid > 0 {
            bins.push(format!("{} die(s) had a soft bin outside 0–32767 that was not the missing value 65535", self.soft_bin_invalid));
        }
        if self.bin_record_invalid > 0 {
            bins.push(format!("{} bin summary record(s) (HBR/SBR) had a bin number outside 0–32767 and were ignored", self.bin_record_invalid));
        }
        if !bins.is_empty() {
            out.push(ParserWarning::error("bin-invalid", format!(
                "{}. Those bins are treated as missing, so the dies show as no bin and do not count as pass or fail.",
                bins.join("; ")
            )));
        }
        if self.coord_invalid > 0 {
            out.push(ParserWarning::error("coordinate-invalid", format!(
                "{} die coordinate(s) were outside -32767 to 32767; those dies are treated as having no position.",
                self.coord_invalid
            )));
        }
        if self.site_invalid > 0 {
            out.push(ParserWarning::error("site-invalid", format!(
                "{} die(s) had a site number outside 0–255; those dies are treated as having no site.",
                self.site_invalid
            )));
        }
        let mut results = vec![];
        if self.result_flagged > 0 {
            results.push(format!(
                "{} test result(s) were flagged by the tester as unusable (alarm, timeout, abort, \
                 unreliable, invalid, or a scale, drift or oscillation error)",
                self.result_flagged
            ));
        }
        if self.result_not_finite > 0 {
            results.push(format!("{} test result(s) were not finite numbers", self.result_not_finite));
        }
        if !results.is_empty() {
            out.push(ParserWarning::warning("result-unusable", format!(
                "{}. Those values are left out; any pass/fail verdict the tester recorded is kept.",
                results.join("; ")
            )));
        }
        if self.test_number_invalid > 0 {
            out.push(ParserWarning::error("test-number-invalid", format!(
                "{} test record(s) had a test number that is not a whole number 0–4294967295; those records were left out.",
                self.test_number_invalid
            )));
        }
        if self.truncated {
            out.push(ParserWarning::warning("file-truncated",
                "The file ends part-way through a record; everything before that point was read. \
                 Testing may have been interrupted.".to_string()));
        }
        if self.mpr_not_read > 0 {
            out.push(ParserWarning::error("records-not-read", format!(
                "{} multiple-result parametric test record(s) (MPR) are not read; those tests are not shown.",
                self.mpr_not_read
            )));
        }
        if self.prr_malformed > 0 {
            out.push(ParserWarning::error("record-malformed", format!(
                "{} part result record(s) (PRR) were too short to hold a hard bin and were dropped.",
                self.prr_malformed
            )));
        }
        let mut parts = vec![];
        if self.parts_unfinished > 0 {
            parts.push(format!("{} part(s) had a part-start record (PIR) but no part result (PRR) and are not shown", self.parts_unfinished));
        }
        if self.parts_without_pir > 0 {
            parts.push(format!("{} part result(s) (PRR) had no part-start record (PIR), so those dies have no test results", self.parts_without_pir));
        }
        if self.results_outside_part > 0 {
            parts.push(format!("{} test result(s) came outside a part (PIR to PRR) and were left out", self.results_outside_part));
        }
        if !parts.is_empty() {
            out.push(ParserWarning::error("parts-incomplete", format!("{}.", parts.join("; "))));
        }
        if self.bytes_skipped > 0 {
            out.push(ParserWarning::error("bytes-skipped", format!(
                "{} byte(s) in the middle of the file were not valid records and were skipped to reach the next record. Any records inside them are lost.",
                self.bytes_skipped
            )));
        }
        if self.far_extra > 0 {
            out.push(ParserWarning::warning("far-repeated", format!(
                "The file holds {} file-start records (FAR), so it is several STDF files joined end to end. Each lot and wafer is read as written; counts add up across all of them.",
                self.far_extra + 1
            )));
        }
        if self.parts_aborted > 0 {
            out.push(ParserWarning::warning("part-ended-abnormally", format!(
                "{} part(s) are marked as ending testing abnormally (PART_FLG bit 2). Their bins are shown as recorded.",
                self.parts_aborted
            )));
        }
        if self.time_invalid > 0 {
            out.push(ParserWarning::warning("time-invalid", format!(
                "{} time(s) were not in the form H:MM:SS D-MMM-YYYY and are shown as written, so they will not sort or compare as times.",
                self.time_invalid
            )));
        }
        out
    }
}

/// A column mapped to a numeric role held values that would not coerce, and
/// those dies have no value for it. `error`: data was dropped.
pub fn value_not_numeric_warning(label: &str, count: u32) -> ParserWarning {
    ParserWarning::error("values-not-numeric", format!(
        "Column mapped to '{label}' contained {count} value(s) that were not usable numbers and were skipped"
    ))
}

/// Several dies share a position with no mapped column telling the passes
/// apart, so they were read as retests. `warning`: an interpretation the caller
/// can change by mapping the column that separates them.
pub fn retests_assumed_warning(named: &str, dies: usize) -> ParserWarning {
    ParserWarning::warning("retests-assumed", format!(
        "{named}: {dies} die position(s) were tested more than once and no mapped column          separates the passes, so they are treated as retests. If they are separate test          passes (e.g. two temperatures), map the column that tells them apart as metadata."
    ))
}

/// A wafer was split into one wafer per value of a mapped column. `warning`:
/// informational, and what the caller asked for by mapping that column.
pub fn wafer_split_warning(named: &str, column: &str, values: &[String]) -> ParserWarning {
    ParserWarning::warning("wafer-split-by-column", format!(
        "{named} was tested in {} passes, told apart by column '{column}' ({}) — each pass is          shown as its own wafer.",
        values.len(), values.join(", ")
    ))
}

/// The "Subdivide file by" columns would have produced far more wafers than
/// the file holds, so they were ignored. `warning`: nothing measured was lost.
pub fn oversplit_warning(columns: &str, wafers: usize, base: usize) -> ParserWarning {
    ParserWarning::warning("subdivide-ignored", format!(
        "Subdividing by '{columns}' would give {wafers} wafers from {base}, so the column varies from die to die rather than from wafer to wafer. The file was loaded without subdividing; to keep a per-die value, map it as 'Display info' or a test value."
    ))
}

/// A column mapped as metadata varies within a single wafer, so it describes
/// dies rather than wafers and was dropped from the wafer/lot properties.
/// `warning`: nothing measured was lost.
pub fn column_varies_warning(column: &str, example: &str) -> ParserWarning {
    ParserWarning::warning("column-varies-within-wafer", format!(
        "Column '{column}' has more than one value within a wafer (e.g. {example}), so it is not          shown as a wafer or lot property."
    ))
}

/// The file holds more than one lot record (MIR), so each wafer is labelled
/// with the lot it was tested under. `warning`: handled correctly, but worth
/// knowing before treating the file as one lot.
pub fn multiple_lot_records_warning(count: usize) -> ParserWarning {
    ParserWarning::warning("multiple-lot-records", format!(
        "This file holds {count} lot records (MIR), so each wafer is labelled with the lot it was          tested under. Bin names and pass bins from the file's HBR/SBR records apply to all of them."
    ))
}

/// One metadata field as a raw key/value pair. `key` is the source field name
/// (e.g. STDF `lotId`, `tstTemp`, `startT`); the host (tsmap) owns friendly
/// labels and which fields to surface — so adding/relabelling a facet never
/// requires republishing this crate. Timestamps are emitted as ISO 8601 strings.
#[derive(Serialize, Clone, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MetaField {
    pub key: String,
    pub value: String,
}

/// Lot-level metadata: every non-empty field from the source's lot record
/// (STDF/ATDF MIR), in record order. Generic so new fields flow through with no
/// type or crate change. Shared across all wafers in the file.
#[derive(Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct LotMeta {
    pub fields: Vec<MetaField>,
}

impl LotMeta {
    /// Push a field if its value is present and non-empty (after trimming).
    pub fn push(&mut self, key: &str, value: Option<String>) {
        push_field(&mut self.fields, key, value);
    }

    /// Look up a field value by key (first match), or None.
    pub fn get(&self, key: &str) -> Option<&str> {
        self.fields.iter().find(|f| f.key == key).map(|f| f.value.as_str())
    }
}

/// Split per-wafer metadata into the fields EVERY wafer carries with the same
/// value — lot/file-level — and what remains on each wafer. The one rule for
/// "is this a lot property or a wafer property", shared by the flat-file
/// assembler and by STDF/ATDF files holding more than one lot record. With one
/// wafer, everything is common, which keeps single-lot output unchanged.
pub fn split_common_fields(per_wafer: Vec<Vec<MetaField>>) -> (Vec<MetaField>, Vec<Vec<MetaField>>) {
    let common: Vec<MetaField> = match per_wafer.first() {
        None => return (Vec::new(), per_wafer),
        Some(first) => first.iter()
            .filter(|f| per_wafer.iter().all(|w| w.iter().any(|g| g.key == f.key && g.value == f.value)))
            .cloned()
            .collect(),
    };
    let residual = per_wafer.into_iter()
        .map(|w| w.into_iter().filter(|g| !common.iter().any(|c| c.key == g.key)).collect())
        .collect();
    (common, residual)
}

/// The equipment an SDR names, as (type key, ID key) pairs in the record's own order — HAND_TYP/HAND_ID, CARD_TYP/CARD_ID,
/// LOAD_*, DIB_*, CABL_*, CONT_*, LASR_*, EXTR_*. One list for the STDF and the ATDF reader, so the two emit the same keys.
pub const SDR_EQUIPMENT: [(&str, &str); 8] = [
    ("handlerType", "handlerId"),         // handler or prober
    ("probeCardType", "probeCardId"),
    ("loadBoardType", "loadBoardId"),
    ("dibType", "dibId"),                 // device interface board
    ("cableType", "cableId"),             // interface cable
    ("contactorType", "contactorId"),
    ("laserType", "laserId"),
    ("extraEquipType", "extraEquipId"),
];

/// Lot records (STDF/ATDF MIR) in a file, and which one each wafer was tested
/// under. The spec allows one per file, but concatenated streams — some
/// systems' way of returning a multi-lot selection as one response — carry
/// several. Assigning each MIR over the file's metadata, as the parsers did,
/// labelled every wafer with the LAST lot. File-level extras (WCR geometry)
/// are kept apart so they survive regardless of where they sit relative to a MIR.
#[derive(Default)]
pub struct LotRecords {
    current: Vec<MetaField>,
    count: usize,
    per_wafer: Vec<Vec<MetaField>>,
    file_fields: Vec<MetaField>,
    /// The equipment each SDR names, by the head and site group it describes (a later SDR for the same pair replaces an earlier).
    equipment: Vec<(u8, u8, Vec<MetaField>)>,
}

impl LotRecords {
    /// A MIR: the lot record for every wafer that follows it.
    pub fn set_lot(&mut self, fields: Vec<MetaField>) {
        self.current = fields;
        self.count += 1;
    }

    /// An SDR's equipment (handler, probe card, load board…) for the wafers of `head` and `site_grp`.
    pub fn add_equipment(&mut self, head: u8, site_grp: u8, fields: Vec<MetaField>) {
        if fields.is_empty() { return; }
        match self.equipment.iter_mut().find(|e| e.0 == head && e.1 == site_grp) {
            Some(e) => e.2 = fields,
            None => self.equipment.push((head, site_grp, fields)),
        }
    }

    /// The equipment for a wafer opened on `head` and `site_grp`. The SDR for that exact pair when there is one; otherwise (a WIR
    /// that names no site group, or a group no SDR described) what every SDR of the head agrees on, since a wafer is not known
    /// to have been tested on equipment its head's site groups do not share.
    pub fn equipment_for(&self, head: u8, site_grp: u8) -> Vec<MetaField> {
        if let Some(e) = self.equipment.iter().find(|e| e.0 == head && e.1 == site_grp) {
            return e.2.clone();
        }
        let mut of_head = self.equipment.iter().filter(|e| e.0 == head);
        let Some(first) = of_head.next() else { return Vec::new() };
        let rest: Vec<_> = of_head.collect();
        first.2.iter()
            .filter(|f| rest.iter().all(|e| e.2.iter().any(|g| g.key == f.key && g.value == f.value)))
            .cloned()
            .collect()
    }

    /// The equipment every SDR in the file names alike: what a file-level view (the file filter) can say of the whole file.
    pub fn common_equipment(&self) -> Vec<MetaField> {
        let Some(first) = self.equipment.first() else { return Vec::new() };
        first.2.iter()
            .filter(|f| self.equipment.iter().all(|e| e.2.iter().any(|g| g.key == f.key && g.value == f.value)))
            .cloned()
            .collect()
    }

    /// File-level fields that are not lot identity (WCR geometry, the V4-2007 VUR).
    pub fn extend_file(&mut self, fields: Vec<MetaField>) {
        self.file_fields.extend(fields);
    }

    /// Push a wafer and record the lot it was tested under — the only way
    /// wafers may be added. This was once a separate `wafer_pushed()` call to
    /// pair with each `wafers.push`; three of the seven push sites forgot it,
    /// and any mismatch makes `finish` fall back to the last lot for every
    /// wafer. One call cannot drift out of step.
    pub fn push_wafer(&mut self, wafers: &mut Vec<WaferData>, wafer: WaferData) {
        wafers.push(wafer);
        self.per_wafer.push(self.current.clone());
    }

    /// The file's `LotMeta`. With one lot record — the normal case — this is
    /// exactly what the parsers produced before (MIR fields, then WCR). With
    /// several, fields every wafer shares stay file-level and the rest move
    /// onto each wafer, ahead of its own WIR/WRR fields.
    pub fn finish(self, wafers: &mut [WaferData], warnings: &mut Vec<ParserWarning>) -> LotMeta {
        let mut fields;
        if self.count <= 1 || self.per_wafer.len() != wafers.len() {
            fields = self.current;
        } else {
            let (common, residual) = split_common_fields(self.per_wafer);
            if residual.iter().any(|r| !r.is_empty()) {
                warnings.push(multiple_lot_records_warning(self.count));
            }
            for (w, mut r) in wafers.iter_mut().zip(residual) {
                r.extend(std::mem::take(&mut w.fields));
                w.fields = r;
            }
            fields = common;
        }
        fields.extend(self.file_fields);
        LotMeta { fields }
    }
}

/// The wafers open at the moment, one per test head — shared by the STDF and
/// ATDF parsers. A WIR/WRR pair brackets a wafer and carries the same
/// HEAD_NUM, and a two-head prober interleaves two wafers' records (STDF V4,
/// "STDF File Ordering", example 5), so each die goes to its own head's wafer.
///
/// Real files are often incomplete, so the structure is inferred leniently and
/// reported: a WIR for a head whose wafer is still open closes that wafer (its
/// WRR is missing), the end of the file closes the rest, and a record whose head
/// matches no open wafer goes to the only open one when there is exactly one.
#[derive(Default)]
pub struct OpenWafers {
    open: Vec<OpenWafer>,
    opened: usize,
    closed_without_wrr: usize,
}

struct OpenWafer {
    head: u8,
    wafer: WaferData,
    from_wir: bool,
    unpositioned: u32,
}

impl OpenWafers {
    /// A WIR: opens a wafer for `head`, closing any wafer still open there.
    pub fn wir(&mut self, head: u8, wafer_id: String, fields: Vec<MetaField>,
               lots: &mut LotRecords, wafers: &mut Vec<WaferData>) {
        if let Some(i) = self.open.iter().position(|w| w.head == head) {
            self.close(i, lots, wafers);
        }
        self.open_wafer(head, wafer_id, fields, true);
    }

    /// A PRR's die. An unpositioned die gets the next per-wafer `die_index`.
    pub fn die(&mut self, head: u8, mut die: DieResult) {
        let i = match self.index_for(head) {
            Some(i) => i,
            None => { self.open_wafer(head, String::new(), Vec::new(), false); self.open.len() - 1 }
        };
        let w = &mut self.open[i];
        if die.x.is_none() {
            die.die_index = Some(w.unpositioned);
            w.unpositioned += 1;
        }
        w.wafer.results.push(die);
    }

    /// A WRR: the wafer it closes, for the caller to complete and push, or
    /// `None` when no wafer is open.
    pub fn wrr(&mut self, head: u8) -> Option<WaferData> {
        let i = self.index_for(head)?;
        Some(self.open.remove(i).wafer)
    }

    /// End of file: closes every wafer still open, in the order they opened.
    pub fn finish(mut self, lots: &mut LotRecords, wafers: &mut Vec<WaferData>) -> Option<ParserWarning> {
        while !self.open.is_empty() {
            self.close(0, lots, wafers);
        }
        (self.closed_without_wrr > 0).then(|| ParserWarning::warning("wafer-end-missing", format!(
            "{} wafer(s) had no wafer-end record (WRR); each was closed at the next wafer on its \
             head or at the end of the file. The file may be incomplete.",
            self.closed_without_wrr
        )))
    }

    fn index_for(&self, head: u8) -> Option<usize> {
        self.open.iter().position(|w| w.head == head)
            .or((self.open.len() == 1).then_some(0))
    }

    fn open_wafer(&mut self, head: u8, wafer_id: String, fields: Vec<MetaField>, from_wir: bool) {
        self.opened += 1;
        let placeholder = wafer_id.is_empty();
        let wafer_id = if placeholder { format!("W{}", self.opened) } else { wafer_id };
        self.open.push(OpenWafer {
            head,
            wafer: WaferData {
                wafer_id, wafer_id_placeholder: placeholder, results: Vec::new(), part_count: None,
                good_count: None, fail_count: None, fields,
            },
            from_wir,
            unpositioned: 0,
        });
    }

    /// Closes a wafer that had no WRR. One with no dies is dropped, as before.
    fn close(&mut self, i: usize, lots: &mut LotRecords, wafers: &mut Vec<WaferData>) {
        let w = self.open.remove(i);
        if w.wafer.results.is_empty() { return; }
        if w.from_wir { self.closed_without_wrr += 1; }
        lots.push_wafer(wafers, w.wafer);
    }
}

/// Shared helper: append a non-empty field. Used for both lot- and wafer-level.
pub fn push_field(fields: &mut Vec<MetaField>, key: &str, value: Option<String>) {
    if let Some(v) = value {
        let t = v.trim();
        if !t.is_empty() {
            fields.push(MetaField { key: key.to_string(), value: t.to_string() });
        }
    }
}

/// Format an STDF U4 timestamp as ISO 8601 `YYYY-MM-DDTHH:MM:SS`, with no zone
/// designator: STDF V4 counts seconds since 1970-01-01 *in the tester's local
/// time zone*, so the digits are local time and the zone is unknown. JavaScript
/// reads a date-time without an offset as local, so it displays as recorded.
/// The host truncates to date-only where it groups by date. Returns None for the zero/sentinel value. Pure (no chrono):
/// a civil-date conversion via the days-from-epoch algorithm.
pub fn epoch_to_iso(secs: u32) -> Option<String> {
    if secs == 0 || secs == u32::MAX {
        return None;
    }
    let days = (secs / 86_400) as i64;
    let rem = secs % 86_400;
    let (hh, mm, ss) = (rem / 3600, (rem % 3600) / 60, rem % 60);
    // Howard Hinnant's civil_from_days (epoch = 1970-01-01).
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = if m <= 2 { y + 1 } else { y };
    Some(format!("{:04}-{:02}-{:02}T{:02}:{:02}:{:02}", year, m, d, hh, mm, ss))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SiteInfo {
    pub head_num: u32,
    pub site_num: u32,
}

/// One bin's human-readable name, from an STDF/ATDF HBR (hard bin) or SBR
/// (soft bin) record — hard and soft bins occupy independent number spaces
/// (STDF V4), so `ParsedStdf` carries separate `hbin_defs`/`sbin_defs`, never
/// mixed. Matches wmap's own `BinDef` shape (`{ bin, name }` — `color` has no
/// STDF/ATDF source, left for the host to set if it wants one).
#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct BinDef {
    pub bin: u32,
    pub name: String,
}

/// Sorts a `bin → name` accumulator (built identically by the STDF and ATDF
/// parsers from HBR/SBR) into the `Vec<BinDef>` `ParsedStdf` carries — sorted
/// by bin number for deterministic output (a `HashMap`'s iteration order
/// isn't). Shared here rather than duplicated per parser since it has no
/// format-specific logic.
pub fn finish_bin_defs(names: HashMap<u32, String>) -> Vec<BinDef> {
    let mut defs: Vec<BinDef> = names.into_iter().map(|(bin, name)| BinDef { bin, name }).collect();
    defs.sort_by_key(|d| d.bin);
    defs
}

/// A single decoded HBR/SBR record — bin number, optional name (blank/absent
/// is `None`, never an empty string), and whether `BIN_PF` was `'P'`. Shared
/// shape for both the STDF (binary) and ATDF (text field-map) decoders, which
/// keep their own decode functions since the extraction mechanics genuinely
/// differ, but produce this same triple.
pub struct BinRecord {
    /// Unchecked — pass it through `SpecCheck::bin_record` before use.
    pub bin: RawField,
    pub name: Option<String>,
    pub pass: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ParsedStdf {
    pub meta: LotMeta,
    pub wafers: Vec<WaferData>,
    pub test_defs: HashMap<String, TestDef>,
    pub sites: Vec<SiteInfo>,
    /// Hard/soft bin names from HBR/SBR, one entry per distinct bin number
    /// that had a non-empty name (a bin with no recorded name is omitted,
    /// not emitted with an empty string — the host falls back to its own
    /// "Bin N" default). Empty array is omitted from the serialised output.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub hbin_defs: Vec<BinDef>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub sbin_defs: Vec<BinDef>,
    /// Hard bin numbers HBR marks Pass (`HBIN_PF == 'P'`) — feeds wmap's
    /// `waferConfig.passBins`, which otherwise defaults to `[1]` regardless
    /// of whether bin 1 is actually this file's pass bin. Empty when no HBR
    /// record had a usable Pass flag; the host leaves wmap's own default in
    /// place rather than passing an empty (meaning "nothing passes") array.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub pass_hbins: Vec<u32>,
    /// Non-fatal advisories surfaced to the host — see `ParserWarning`. Branch on
    /// `code`, display `message`. Empty array is omitted from the serialised output.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub warnings: Vec<ParserWarning>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn epoch_to_iso_converts_known_timestamps() {
        // 1234567890 seconds = 2009-02-13 23:31:30 (local time, no zone)
        assert_eq!(epoch_to_iso(1_234_567_890).as_deref(), Some("2009-02-13T23:31:30"));
        // Unix epoch
        assert_eq!(epoch_to_iso(0), None); // 0 treated as "unset"
        assert_eq!(epoch_to_iso(1).as_deref(), Some("1970-01-01T00:00:01"));
        assert_eq!(epoch_to_iso(u32::MAX), None); // sentinel
    }

    #[test]
    fn die_result_serialises_test_pass_camel_case_and_omits_empty() {
        let mut die = DieResult {
            x: Some(1), y: Some(2), die_index: None, hbin: Some(1), sbin: None, site_num: None, part_id: None, supersedes: None,
            test_values: TestMap::new(), test_pass: TestMap::new(),
        };
        let json = serde_json::to_string(&die).unwrap();
        assert!(!json.contains("testPass"), "empty map must serialise to nothing: {json}");
        die.test_pass.insert("2001", true);
        let json = serde_json::to_string(&die).unwrap();
        assert!(json.contains("\"testPass\":{\"2001\":true}"), "camelCase key expected: {json}");
    }

    #[test]
    fn die_result_omits_x_y_when_unpositioned_and_serialises_die_index() {
        let die = DieResult {
            x: None, y: None, die_index: Some(3), hbin: Some(1), sbin: None, site_num: None, part_id: None, supersedes: None,
            test_values: TestMap::new(), test_pass: TestMap::new(),
        };
        let json = serde_json::to_string(&die).unwrap();
        assert!(!json.contains("\"x\""), "unpositioned die must omit x: {json}");
        assert!(!json.contains("\"y\""), "unpositioned die must omit y: {json}");
        assert!(json.contains("\"dieIndex\":3"), "die_index expected: {json}");
    }

    /// The full warning surface, in one place. A host branches on `code`, so a
    /// code is API: renaming one silently breaks every caller that handled it,
    /// and there is no compiler error anywhere to catch that. This test is the
    /// list — changing it is the deliberate act of changing the API.
    #[test]
    fn every_warning_code_and_severity_is_as_documented() {
        let wafer = |id: &str, positioned: bool| WaferData {
            wafer_id: id.to_string(), wafer_id_placeholder: false,
            results: vec![DieResult {
                x: if positioned { Some(1) } else { None },
                y: if positioned { Some(1) } else { None },
                die_index: if positioned { None } else { Some(0) },
                hbin: Some(1), sbin: None, site_num: None, part_id: None, supersedes: None,
                test_values: TestMap::new(), test_pass: TestMap::new(),
            }],
            part_count: None, good_count: None, fail_count: None, fields: vec![],
        };

        let mut invalid = SpecCheck::default();
        invalid.hard_bin(RawField::Value(40_000));
        invalid.position(RawField::Value(40_000), RawField::Value(0));
        invalid.site(Some(300));
        invalid.prr_malformed();
        invalid.result(ResultFlags { not_executed: false, unusable: true }, 1.0);
        invalid.mpr_not_read();
        invalid.file_truncated();
        invalid.part_unfinished();
        invalid.bytes_skipped(9);
        invalid.far_repeated();
        invalid.part_aborted();
        invalid.time_invalid();

        let all: Vec<ParserWarning> = vec![
            position_warnings(&[wafer("W01", false)]).remove(0),
            invalid.warnings()[0].clone(),
            invalid.warnings()[1].clone(),
            invalid.warnings()[2].clone(),
            invalid.warnings()[3].clone(),
            invalid.warnings()[4].clone(),
            invalid.warnings()[5].clone(),
            invalid.warnings()[6].clone(),
            value_not_numeric_warning("Vdd", 7),
            retests_assumed_warning("Wafer W01", 4),
            wafer_split_warning("Wafer W01", "temp", &["25".into(), "85".into()]),
            column_varies_warning("stamp", "12:00"),
            oversplit_warning("vdd", 200, 1),
            multiple_lot_records_warning(2),
            {
                let mut open = OpenWafers::default();
                let (mut lots, mut wafers) = (LotRecords::default(), Vec::new());
                open.wir(1, "W".into(), vec![], &mut lots, &mut wafers);
                open.die(1, wafer("x", true).results.remove(0));
                open.finish(&mut lots, &mut wafers).unwrap()
            },
            invalid.warnings()[7].clone(),
            invalid.warnings()[8].clone(),
            invalid.warnings()[9].clone(),
            invalid.warnings()[10].clone(),
            invalid.warnings()[11].clone(),
            consistency_warnings(&[wafer("W01", true)], Some(5)).remove(0),
            {
                let twice = vec![wafer("W01", false), wafer("W01", false)];
                consistency_warnings(&twice, None).into_iter().find(|w| w.code == "wafer-repeated").unwrap()
            },
            {
                let mut dup = wafer("W01", true);
                dup.results.push(dup.results[0].clone());
                consistency_warnings(&[dup], None).into_iter().find(|w| w.code == "positions-repeated").unwrap()
            },
        ];

        // `error` is reserved for "a number or a plot built from this can
        // mislead, because data was dropped or a value was substituted".
        let expected = [
            ("unpositioned-dies",           "error"),
            ("bin-invalid",                 "error"),
            ("coordinate-invalid",          "error"),
            ("site-invalid",                "error"),
            ("result-unusable",             "warning"),
            ("file-truncated",              "warning"),
            ("records-not-read",            "error"),
            ("record-malformed",            "error"),
            ("values-not-numeric",          "error"),
            ("retests-assumed",             "warning"),
            ("wafer-split-by-column",       "warning"),
            ("column-varies-within-wafer",  "warning"),
            ("subdivide-ignored",           "warning"),
            ("multiple-lot-records",        "warning"),
            ("wafer-end-missing",           "warning"),
            ("parts-incomplete",            "error"),
            ("bytes-skipped",               "error"),
            ("far-repeated",                "warning"),
            ("part-ended-abnormally",       "warning"),
            ("time-invalid",                "warning"),
            ("part-count-mismatch",         "warning"),
            ("wafer-repeated",              "error"),
            ("positions-repeated",          "warning"),
        ];
        assert_eq!(all.len(), expected.len(), "a warning kind was added without extending this test");
        for (w, (code, severity)) in all.iter().zip(expected) {
            assert_eq!(w.code, code, "warning code changed — this is an API break: {w:?}");
            assert_eq!(w.severity, severity, "severity changed for {code}");
            assert!(!w.message.is_empty(), "{code} has no message");
            assert!(w.severity == "error" || w.severity == "warning", "{code}: unknown severity");
        }

        // Codes are kebab-case and distinct — a duplicate would make two
        // different situations indistinguishable to a host that branches.
        let codes: Vec<&str> = all.iter().map(|w| w.code).collect();
        let mut unique = codes.clone();
        unique.sort_unstable();
        unique.dedup();
        assert_eq!(unique.len(), codes.len(), "duplicate warning code: {codes:?}");
        for c in codes {
            assert!(c.chars().all(|ch| ch.is_ascii_lowercase() || ch == '-'), "not kebab-case: {c}");
        }
    }

    #[test]
    fn bins_follow_the_stdf_v4_ranges_and_missing_values() {
        let mut c = SpecCheck::default();
        assert_eq!(c.hard_bin(RawField::Value(0)), Some(0), "bin 0 is legal");
        assert_eq!(c.hard_bin(RawField::Value(32_767)), Some(32_767));
        assert_eq!(c.soft_bin(RawField::Value(0)), Some(0));
        assert_eq!(c.soft_bin(RawField::Value(65_535)), None, "65535 is SOFT_BIN's missing value");
        assert_eq!(c.soft_bin(RawField::Absent), None, "an omitted trailing SOFT_BIN is missing");
        assert!(c.warnings().is_empty(), "every value so far is legal: {:?}", c.warnings());

        assert_eq!(c.hard_bin(RawField::Value(32_768)), None);
        assert_eq!(c.hard_bin(RawField::Value(65_535)), None, "HARD_BIN has no missing value; 65535 is invalid");
        assert_eq!(c.hard_bin(RawField::Absent), None);
        assert_eq!(c.hard_bin(RawField::Unreadable), None);
        assert_eq!(c.soft_bin(RawField::Value(40_000)), None);
        assert_eq!(c.soft_bin(RawField::Value(-1)), None);
        assert_eq!(c.bin_record(RawField::Value(32_768)), None);
        assert_eq!(c.bin_record(RawField::Absent), None, "a bin record with no number is skipped, not bin 0");

        let w = c.warnings();
        assert_eq!(w.len(), 1);
        assert_eq!(w[0].code, "bin-invalid");
        assert!(w[0].message.contains("1 die(s) had no hard bin"), "{}", w[0].message);
        assert!(w[0].message.contains("3 die(s) had a hard bin outside"), "{}", w[0].message);
        assert!(w[0].message.contains("2 die(s) had a soft bin outside"), "{}", w[0].message);
        assert!(w[0].message.contains("2 bin summary record(s)"), "{}", w[0].message);
    }

    #[test]
    fn coordinates_follow_the_stdf_v4_range_and_missing_value() {
        let mut c = SpecCheck::default();
        assert_eq!(c.position(RawField::Value(-32_767), RawField::Value(32_767)), Some((-32_767, 32_767)));
        assert_eq!(c.position(RawField::Value(COORD_MISSING), RawField::Value(3)), None, "-32768 is missing");
        assert_eq!(c.position(RawField::Absent, RawField::Absent), None);
        assert!(c.warnings().is_empty(), "missing is not invalid: {:?}", c.warnings());
        assert_eq!(c.position(RawField::Value(40_000), RawField::Value(3)), None);
        assert_eq!(c.warnings()[0].code, "coordinate-invalid");
    }

    #[test]
    fn result_flags_follow_the_stdf_v4_usefulness_rule() {
        // TEST_FLG bits 0-5 and PARM_FLG bits 0-2 each make RESULT unusable.
        for bit in 0..6 {
            assert!(ResultFlags::from_stdf(1 << bit, 0).unusable, "TEST_FLG bit {bit}");
        }
        for bit in 0..3 {
            assert!(ResultFlags::from_stdf(0, 1 << bit).unusable, "PARM_FLG bit {bit}");
        }
        // Bits 6-7 are the verdict; PARM_FLG 3-7 describe the value, not its validity.
        assert!(!ResultFlags::from_stdf(0xC0, 0xF8).unusable);
        assert!(ResultFlags::from_stdf(0x10, 0).not_executed);

        for c in ["A", "U", "T", "N", "X", "S", "D", "O", "ad"] {
            assert!(ResultFlags::from_atdf(c).unusable, "ATDF alarm flag {c}");
        }
        for c in ["", "H", "L", "HL"] {
            assert!(!ResultFlags::from_atdf(c).unusable, "ATDF flag {c:?} is not an alarm");
        }
        assert!(ResultFlags::from_atdf("N").not_executed);

        let mut c = SpecCheck::default();
        let ok = ResultFlags::default();
        assert_eq!(c.result(ok, 0.0), Some(0.0), "a zero reading is a reading");
        assert_eq!(c.result(ResultFlags { not_executed: true, unusable: true }, 1.0), None);
        assert!(c.warnings().is_empty(), "a test that was not executed is not reported");
        assert_eq!(c.result(ResultFlags { not_executed: false, unusable: true }, 1.0), None);
        assert_eq!(c.result(ok, f64::NAN), None);
        assert_eq!(c.result(ok, f64::INFINITY), None);
        let w = c.warnings();
        assert_eq!(w[0].code, "result-unusable");
        assert!(w[0].message.contains("1 test result(s) were flagged"), "{}", w[0].message);
        assert!(w[0].message.contains("2 test result(s) were not finite"), "{}", w[0].message);

        assert_eq!(ResultFlags { not_executed: true, unusable: true }.verdict(Some(false)), None);
        assert_eq!(ResultFlags { not_executed: false, unusable: true }.verdict(Some(false)), Some(false),
            "an unusable value still keeps its verdict");
    }

    #[test]
    fn raw_field_from_atdf_text() {
        assert_eq!(RawField::from_text(""), RawField::Absent);
        assert_eq!(RawField::from_text("  "), RawField::Absent);
        assert_eq!(RawField::from_text("7"), RawField::Value(7));
        assert_eq!(RawField::from_text("-32768"), RawField::Value(-32_768));
        assert_eq!(RawField::from_text("seven"), RawField::Unreadable);
    }

    #[test]
    fn warning_serialises_as_code_message_severity() {
        let mut c = SpecCheck::default();
        c.hard_bin(RawField::Absent);
        let json = serde_json::to_string(&c.warnings()[0]).unwrap();
        assert!(json.contains("\"code\":\"bin-invalid\""), "{json}");
        assert!(json.contains("\"severity\":\"error\""), "{json}");
        assert!(json.contains("\"message\":"), "{json}");
    }

    #[test]
    fn lot_meta_push_skips_empty_and_get_finds() {
        let mut m = LotMeta::default();
        m.push("lotId", Some("LOT-1".into()));
        m.push("partType", Some("  ".into())); // whitespace → skipped
        m.push("nodeName", None);              // none → skipped
        assert_eq!(m.fields.len(), 1);
        assert_eq!(m.get("lotId"), Some("LOT-1"));
        assert_eq!(m.get("partType"), None);
    }
}
