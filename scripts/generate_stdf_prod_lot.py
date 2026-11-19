#!/usr/bin/env python3
"""Generate a synthetic production lot: one process, high yield, and the spatial and equipment signatures a test
engineer meets in production, each with a known cause. The second sample lot beside PVT-LOT-05 (a corner lot): that one
shows process groups; this one shows where on the wafer and on the tester dies are lost.

Produces `<LOT>.zip` of one STDF file per wafer (`<LOT>_W01.stdf` …), as a production prober writes them: 25 wafers on
300 mm, ~580 dies each, 4-site parallel test. Run:

    python3 scripts/generate_stdf_prod_lot.py sample_data/PROD-LOT-12.zip

Test flow and bins (a die takes the bin of the FIRST test it fails, in flow order):

  1000 cont_open_short  F            bin 2 Open/short (soft 21 open, 22 short)
  1100 iddq_uA          P  hi 40 uA  bin 3 Leakage    (soft 31)
  1200 idd_active_mA    P  80-140 mA bin 6 Idd        (soft 61 low, 62 high)
  1300 vmin_mV          P  hi 760 mV bin 5 Speed      (soft 52 Vmin)
  1400 fmax_MHz         P  lo 1450   bin 5 Speed      (soft 51 Fmax)
  2000 scan_atpg        F            bin 4 Functional (soft 41 scan)
  2100 mbist            F            bin 4 Functional (soft 42 memory)

What the lot holds, and why (each a feature to find, none hidden in another):

  - Random defects: a few per cent of dies fail scan or memory BIST anywhere on the wafer (defect density).
  - Edge-ring leakage on W03-W05: an etch excursion leaves the outer ring's Iddq ~4x high, so those wafers lose their
    edge to bin 3. A pattern on three wafers of 25: a wafer-level signature, not a lot-wide one.
  - A scratch on W09: dies along a line fail scan (bin 4).
  - A centre cluster on W17: dies within 3 pitches of the centre run slow (Vmin up, Fmax down), bin 5.
  - A reticle repeat: one die position in every 4 x 4 reticle shot (column 2, row 1) fails memory BIST far more often,
    on every wafer: a mask defect. Set Setup > Reticle to 4 x 4 dies to see it.
  - Probe wear on site 2: its open/short fails rise wafer by wafer from W01 to W12; the card is cleaned before W13 and
    the rise starts again. A trend over wafer order, on one site only.

Built with stdf_spec.py and checked by validate_stdf_atdf.py, as every generator here. Deterministic (fixed seeds).
"""
import math
import random
import sys
from pathlib import Path

import stdf_spec as S
from fixture_paths import fixture_path
from lot_files import write_lot_zip

LOT_ID_DEFAULT = 'PROD-LOT-12'
WAFERS = [f'W{n:02d}' for n in range(1, 26)]
SITES = [1, 2, 3, 4]
RADIUS = 13
RETICLE = 4
DEFECT_POS = (2, 1)                  # reticle column, row of the mask defect
EDGE_LEAK_WAFERS = {'W03', 'W04', 'W05'}
SCRATCH_WAFER = 'W09'
CLUSTER_WAFER = 'W17'
CLEANED_BEFORE = 13                  # site 2's probe card is cleaned before this wafer

# (number, name, units, lo, hi, kind)
TESTS = [
    (1000, 'cont_open_short', '',   None,  None,  'F'),
    (1100, 'iddq_uA',         'uA', None,  40.0,  'P'),
    (1200, 'idd_active_mA',   'mA', 80.0,  140.0, 'P'),
    (1300, 'vmin_mV',         'mV', None,  760.0, 'P'),
    (1400, 'fmax_MHz',        'MHz', 1450.0, None, 'P'),
    (2000, 'scan_atpg',       '',   None,  None,  'F'),
    (2100, 'mbist',           '',   None,  None,  'F'),
]
HARD_BINS = [(1, 'P', 'Pass'), (2, 'F', 'Open/short'), (3, 'F', 'Leakage'), (4, 'F', 'Functional'), (5, 'F', 'Speed'),
             (6, 'F', 'Idd')]
SOFT_BINS = [(1, 'P', 'Pass'), (21, 'F', 'Open'), (22, 'F', 'Short'), (31, 'F', 'Iddq high'), (41, 'F', 'Scan'),
             (42, 'F', 'Memory BIST'), (51, 'F', 'Fmax low'), (52, 'F', 'Vmin high'), (61, 'F', 'Idd low'),
             (62, 'F', 'Idd high')]


def wafer_dies() -> list[tuple[int, int]]:
    return [(x, y) for y in range(-RADIUS, RADIUS + 1) for x in range(-RADIUS, RADIUS + 1)
            if x * x + y * y <= RADIUS * RADIUS * 1.1]


def die_pitch(dies: list[tuple[int, int]], wafer_mm: float = 300.0) -> float:
    """The largest pitch (0.1 mm steps) at which every die, corners included, lies on the wafer with a small margin:
    a probed die is always a whole die on the wafer."""
    far = max(math.hypot(abs(x) + 0.5, abs(y) + 0.5) for x, y in dies)
    return math.floor((wafer_mm / 2 - 0.5) / far * 10) / 10


def on_scratch(x: int, y: int) -> bool:
    # A line across the lower-left to upper-right of the wafer, about one die wide.
    return -10 <= x <= 8 and abs(0.8 * x + 2 - y) / math.hypot(0.8, 1) < 0.6


def site2_open_p(wafer_number: int) -> float:
    worn = wafer_number - 1 if wafer_number < CLEANED_BEFORE else wafer_number - CLEANED_BEFORE
    return 0.002 + 0.003 * worn


def die_results(wafer_id: str, wafer_number: int, x: int, y: int, site: int, w_offset: float,
                rng: random.Random) -> dict[int, tuple[float, bool]]:
    r = math.hypot(x, y)
    z = w_offset + rng.gauss(0, 1)                                   # the die's speed: fast is leaky and quick
    out: dict[int, tuple[float, bool]] = {}
    # Continuity: rare, but site 2 wears.
    p_open = 0.003 + (site2_open_p(wafer_number) if site == 2 else 0.0)
    out[1000] = (0.0, rng.random() >= p_open)
    iddq = 12.0 * math.exp(0.35 * z + rng.gauss(0, 0.2))
    if wafer_id in EDGE_LEAK_WAFERS and r > 10.5:
        iddq *= 4.0
    out[1100] = (iddq, iddq <= 40.0)
    idd = 110.0 + 8.0 * z + rng.gauss(0, 4.0)
    out[1200] = (idd, 80.0 <= idd <= 140.0)
    vmin = 680.0 - 25.0 * z + rng.gauss(0, 15.0)
    fmax = 1620.0 + 60.0 * z + rng.gauss(0, 25.0)
    if wafer_id == CLUSTER_WAFER and r < 3.2:
        vmin += 95.0
        fmax -= 170.0
    out[1300] = (vmin, vmin <= 760.0)
    out[1400] = (fmax, fmax >= 1450.0)
    # Random defects, slightly clustered: a die next to the wafer's busier zones is a little more likely to have one.
    defect = rng.random() < 0.045 * (1.0 + 0.4 * (r / RADIUS))
    scan_fail = (defect and rng.random() < 0.55) or (wafer_id == SCRATCH_WAFER and on_scratch(x, y))
    out[2000] = (0.0, not scan_fail)
    reticle_defect = (x % RETICLE, y % RETICLE) == DEFECT_POS and rng.random() < 0.30
    mbist_fail = (defect and not scan_fail) or reticle_defect or rng.random() < 0.004
    out[2100] = (0.0, not mbist_fail)
    return out


def bins_for(results: dict[int, tuple[float, bool]], rng: random.Random) -> tuple[int, int]:
    for num, _name, _u, lo, hi, _kind in TESTS:
        val, ok = results[num]
        if ok:
            continue
        if num == 1000: return 2, (21 if rng.random() < 0.6 else 22)
        if num == 1100: return 3, 31
        if num == 1200: return 6, (61 if lo is not None and val < lo else 62)
        if num == 1300: return 5, 52
        if num == 1400: return 5, 51
        if num == 2000: return 4, 41
        return 4, 42
    return 1, 1


def generate(output_path: Path) -> None:
    lot_id = output_path.stem
    dies = wafer_dies()
    pitch = die_pitch(dies)
    rng = random.Random(1201)
    members = []
    part = 1
    total_good = total = 0
    for n, wafer_id in enumerate(WAFERS, start=1):
        w_offset = rng.gauss(0, 0.25)
        buf = bytearray()
        start = S.TS_BASE + (n - 1) * 3600
        buf += S.far()
        buf += S.mir(lot_id, 'CHIP-PRD', 'prod_flow', 'UT-9000-A', 'node-03', job_rev='2.3', tst_temp='25',
                     oper_nam='c.wong', setup_t=start, start_t=start + 120)
        buf += S.sdr(1, 1, SITES, hand_typ='Prober', hand_id='PRB-14', card_typ='Vertical', card_id='PC-0311')
        buf += S.wcr(300.0, pitch, pitch, 3, 'D', 0, 0, 'R', 'U')
        buf += S.wir(1, wafer_id, site_grp=1, start_t=start + 180)
        hb = {b: 0 for b, _p, _n in HARD_BINS}
        sb = {b: 0 for b, _p, _n in SOFT_BINS}
        good = 0
        for batch_start in range(0, len(dies), len(SITES)):
            batch = dies[batch_start: batch_start + len(SITES)]
            for i, _ in enumerate(batch):
                buf += S.pir(1, SITES[i])
            for i, (x, y) in enumerate(batch):
                site = SITES[i]
                first = batch_start == 0 and i == 0
                res = die_results(wafer_id, n, x, y, site, w_offset, rng)
                for num, name, units, lo, hi, kind in TESTS:
                    val, ok = res[num]
                    if kind == 'P':
                        buf += S.ptr(num, 1, site, val, ok, name, lo, hi, units, first)
                    else:
                        buf += S.ftr(num, 1, site, ok, name)
                hbin, sbin = bins_for(res, rng)
                passed = hbin == 1
                buf += S.prr(1, site, x, y, hbin, sbin, part, passed, num_test=len(TESTS))
                hb[hbin] += 1
                sb[sbin] += 1
                good += passed
                part += 1
        buf += S.wrr(1, wafer_id, len(dies), good, site_grp=1, finish_t=start + 3300)
        for b, pf, name in HARD_BINS:
            buf += S.hbr(b, hb[b], pf, name)
        for b, pf, name in SOFT_BINS:
            buf += S.sbr(b, sb[b], pf, name)
        buf += S.file_end(len(dies), good, finish_t=start + 3400)
        members.append((f'{lot_id}_{wafer_id}.stdf', bytes(buf)))
        total += len(dies)
        total_good += good
        print(f'  {wafer_id}: yield {good / len(dies):.1%}')
    write_lot_zip(output_path.with_suffix('.zip'), members, loose=False)
    print(f'Written {len(members)} wafer files -> {output_path.with_suffix(".zip")}  ({len(dies)} dies per wafer, '
          f'pitch {pitch} mm, lot yield {total_good / total:.1%})')


if __name__ == '__main__':
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else fixture_path(f'{LOT_ID_DEFAULT}.zip')
    generate(out)
