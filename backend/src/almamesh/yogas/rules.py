"""Classical yoga rules — audited, cited, fully traced.

Every rule here implements a classical formation condition faithfully or does
not exist: rules from the previous YAML catalog whose classical definitions
could not be implemented faithfully were DELETED rather than approximated
(e.g. Pushkala, Lakshmi and Sankha hinge on an undefined "strong lagna lord";
Mahabhagya needs day-birth + gender; "Kendra-Trikona Balance" and
"Dwi-Panchaka" have no classical source; generic two-planet conjunctions like
"Budha-Sani" are not named classical yogas). The Mars-Jupiter conjunction the
old catalog mislabeled "Kahal Yoga" is correctly Guru-Mangala; Kahala proper
(a 4th/9th-lord yoga whose "strong lagna lord" clause is judgment-dependent)
is intentionally not implemented.

Citations are abbreviated as:
- BPHS: Brihat Parashara Hora Shastra (adhyaya named inline)
- Phaladeepika: Mantreswara's Phaladeepika
- UK: Uttara Kalamrita
- 300IC: B.V. Raman, Three Hundred Important Combinations
"""

from __future__ import annotations

from collections.abc import Callable

from almamesh.schemas.astrology import SiderealContext, YogaData
from almamesh.yogas.families.conjunctions import (
    rule_budha_aditya,
    rule_chandra_mangala,
    rule_guru_mangala,
)
from almamesh.yogas.families.exchange import rule_dhana, rule_parivartana
from almamesh.yogas.families.lunar import rule_adhi, rule_chandra_yogas, rule_gajakesari
from almamesh.yogas.families.mahapurusha import rule_pancha_mahapurusha
from almamesh.yogas.families.nodal import rule_kala_sarpa
from almamesh.yogas.families.occupancy import (
    rule_amala,
    rule_chatussagara,
    rule_kartari,
    rule_saraswati,
)
from almamesh.yogas.families.raja import rule_raja_kendra_trikona, rule_yogakaraka
from almamesh.yogas.families.reversal import rule_neecha_bhanga, rule_vipareeta
from almamesh.yogas.families.solar import rule_surya_yogas

# One rule = one classical formation family; each returns ZERO or more fully
# traced yogas. ValueError from a rule marks it malformed (-> YogaRuleError in
# the engine); anything else is a genuine bug and propagates untouched.
RuleFn = Callable[[SiderealContext], list[YogaData]]

CLASSICAL_RULES: tuple[tuple[str, RuleFn], ...] = (
    ("pancha_mahapurusha", rule_pancha_mahapurusha),
    ("gajakesari", rule_gajakesari),
    ("budha_aditya", rule_budha_aditya),
    ("chandra_mangala", rule_chandra_mangala),
    ("guru_mangala", rule_guru_mangala),
    ("chandra_yogas", rule_chandra_yogas),
    ("surya_yogas", rule_surya_yogas),
    ("adhi", rule_adhi),
    ("amala", rule_amala),
    ("kartari", rule_kartari),
    ("raja_kendra_trikona", rule_raja_kendra_trikona),
    ("yogakaraka", rule_yogakaraka),
    ("neecha_bhanga", rule_neecha_bhanga),
    ("vipareeta", rule_vipareeta),
    ("parivartana", rule_parivartana),
    ("dhana", rule_dhana),
    ("kala_sarpa", rule_kala_sarpa),
    ("chatussagara", rule_chatussagara),
    ("saraswati", rule_saraswati),
)
