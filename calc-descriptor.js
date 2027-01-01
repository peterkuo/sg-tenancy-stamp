'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "sg-tenancy-stamp",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "SG",
    "jurisdiction": "SG-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2014-02-22",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "Inland Revenue Authority of Singapore (IRAS)",
    "officialUrl": "https://www.iras.gov.sg/taxes/stamp-duty/for-property/renting-a-property",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Singapore",
    "sources": [
      "IRAS Stamp Duty for Renting a Property (0.4% Lease Duty Rate, 4-Year Cap & S$1,000 AAR Exemption)",
      "IRAS Calculating Lease Duty Based on Average Annual Rent (AAR), rounded down to nearest dollar with minimum S$1 duty",
      "Stamp Duties Act 1929 First Schedule (AAR annualized over a whole year)"
    ],
    "exclusions": [
      "Excludes GST, stamp duty for lease variations/assignments, late-stamping penalties, and individual HDB/URA eligibility rules",
      "Diplomatic clause (12+2 / 10+2), 30-day warranty, deposit (1-2m), and minor repair caps reflect market TA conventions"
    ],
    "assumptions": [
      "Monthly rent includes maintenance and furniture fees (excluding GST) and remains constant over the lease term",
      "Fixed whole-month tenancy duration between 1 and 120 months; AAR equals monthly rent multiplied by 12"
    ]
  },
  "ruleSets": [
    {
      "id": "sg-iras-2014-2026",
      "from": "2014-02-22",
      "toExclusive": "2027-01-01",
      "paramsRef": "sg2026"
    }
  ],
  "format": {
    "currency": "SGD",
    "moneyDigits": 0,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "FLOOR"
  },
  "inputs": [
    {
      "id": "monthlyRent",
      "type": "money",
      "min": "50",
      "max": "100000",
      "default": "3500",
      "privacy": "private",
      "required": true
    },
    {
      "id": "leaseMonths",
      "type": "integer",
      "min": "1",
      "max": "120",
      "default": "24",
      "privacy": "public",
      "required": true
    },
    {
      "id": "depositMonths",
      "type": "enum",
      "options": [
        "1",
        "2"
      ],
      "default": "2",
      "privacy": "public",
      "required": true
    },
    {
      "id": "diploMode",
      "type": "enum",
      "options": [
        "12plus2",
        "10plus2",
        "none"
      ],
      "default": "12plus2",
      "privacy": "public",
      "required": true
    },
    {
      "id": "repairCap",
      "type": "enum",
      "options": [
        "150",
        "200",
        "250"
      ],
      "default": "200",
      "privacy": "public",
      "required": true
    },
    {
      "id": "repairSample",
      "type": "money",
      "min": "0",
      "max": "10000",
      "default": "320",
      "privacy": "private",
      "required": true
    },
    {
      "id": "startDate",
      "type": "date",
      "default": "2026-01-01",
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "sg-standard-24m",
      "kind": "synthetic",
      "values": {
        "monthlyRent": "3500",
        "leaseMonths": "24",
        "depositMonths": "2",
        "diploMode": "12plus2",
        "repairCap": "200",
        "repairSample": "320",
        "startDate": "2026-01-01"
      }
    },
    {
      "id": "sg-long-60m-cap",
      "kind": "synthetic",
      "values": {
        "monthlyRent": "3000",
        "leaseMonths": "60",
        "depositMonths": "2",
        "diploMode": "12plus2",
        "repairCap": "200",
        "repairSample": "320",
        "startDate": "2026-01-01"
      }
    }
  ],
  "params": {
    "sg2026": {
      "rateNum": "4",
      "rateDen": "1000",
      "aarExemptThreshold": "1000",
      "maxLeaseMonthsCap": "48",
      "minStampDuty": "1",
      "monthsPerYear": "12",
      "capYears": "4",
      "diploNoticeMonths": "2",
      "diploMinStayMap": {
        "12plus2": {
          "minStay": "12"
        },
        "10plus2": {
          "minStay": "10"
        },
        "none": {
          "minStay": "0"
        }
      },
      "depositMap": {
        "1": {
          "months": "1"
        },
        "2": {
          "months": "2"
        }
      },
      "repairCapMap": {
        "150": {
          "cap": "150"
        },
        "200": {
          "cap": "200"
        },
        "250": {
          "cap": "250"
        }
      }
    }
  },
  "nodes": [
    {
      "id": "totalRent",
      "op": "math.mul",
      "args": [
        "$in.monthlyRent",
        "$in.leaseMonths"
      ]
    },
    {
      "id": "aar",
      "op": "math.mul",
      "args": [
        "$in.monthlyRent",
        "$p.monthsPerYear"
      ]
    },
    {
      "id": "exempt",
      "op": "logic.lte",
      "args": [
        "$n.aar",
        "$p.aarExemptThreshold"
      ]
    },
    {
      "id": "overFourYears",
      "op": "logic.gt",
      "args": [
        "$in.leaseMonths",
        "$p.maxLeaseMonthsCap"
      ]
    },
    {
      "id": "cap4yBase",
      "op": "math.mul",
      "args": [
        "$n.aar",
        "$p.capYears"
      ]
    },
    {
      "id": "dutyBase",
      "op": "logic.if",
      "args": [
        "$n.overFourYears",
        "$n.cap4yBase",
        "$n.totalRent"
      ]
    },
    {
      "id": "flooredDuty",
      "op": "math.mulDivRound",
      "args": [
        "$n.dutyBase",
        "$p.rateNum",
        "$p.rateDen"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "dutyWithMin",
      "op": "math.max",
      "args": [
        "$p.minStampDuty",
        "$n.flooredDuty"
      ]
    },
    {
      "id": "stampDuty",
      "op": "logic.if",
      "args": [
        "$n.exempt",
        {
          "int": "0"
        },
        "$n.dutyWithMin"
      ]
    },
    {
      "id": "depositMonthsNum",
      "op": "lookup.exact",
      "args": [
        "$p.depositMap",
        "$in.depositMonths"
      ],
      "field": "months"
    },
    {
      "id": "depositAmount",
      "op": "math.mul",
      "args": [
        "$in.monthlyRent",
        "$n.depositMonthsNum"
      ]
    },
    {
      "id": "firstPlusDeposit",
      "op": "math.add",
      "args": [
        "$in.monthlyRent",
        "$n.depositAmount"
      ]
    },
    {
      "id": "upfrontCash",
      "op": "math.add",
      "args": [
        "$n.firstPlusDeposit",
        "$n.stampDuty"
      ]
    },
    {
      "id": "repairCapNum",
      "op": "lookup.exact",
      "args": [
        "$p.repairCapMap",
        "$in.repairCap"
      ],
      "field": "cap"
    },
    {
      "id": "tenantPays",
      "op": "math.min",
      "args": [
        "$in.repairSample",
        "$n.repairCapNum"
      ]
    },
    {
      "id": "repairDiff",
      "op": "math.sub",
      "args": [
        "$in.repairSample",
        "$n.repairCapNum"
      ]
    },
    {
      "id": "landlordPays",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.repairDiff"
      ]
    },
    {
      "id": "diploEnabled",
      "op": "logic.ne",
      "args": [
        "$in.diploMode",
        {
          "literal": "none"
        }
      ]
    },
    {
      "id": "diploMinStay",
      "op": "lookup.exact",
      "args": [
        "$p.diploMinStayMap",
        "$in.diploMode"
      ],
      "field": "minStay"
    },
    {
      "id": "diploExitMonthsRaw",
      "op": "math.add",
      "args": [
        "$n.diploMinStay",
        "$p.diploNoticeMonths"
      ]
    },
    {
      "id": "diploHasRoom",
      "op": "logic.gt",
      "args": [
        "$in.leaseMonths",
        "$n.diploExitMonthsRaw"
      ]
    },
    {
      "id": "diploApplicable",
      "op": "logic.and",
      "args": [
        "$n.diploEnabled",
        "$n.diploHasRoom"
      ]
    },
    {
      "id": "diploMinStayMonths",
      "op": "logic.if",
      "args": [
        "$n.diploApplicable",
        "$n.diploMinStay",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "earliestExitMonths",
      "op": "logic.if",
      "args": [
        "$n.diploApplicable",
        "$n.diploExitMonthsRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "remainingMonthsRaw",
      "op": "math.sub",
      "args": [
        "$in.leaseMonths",
        "$n.diploExitMonthsRaw"
      ]
    },
    {
      "id": "remainingMonths",
      "op": "logic.if",
      "args": [
        "$n.diploApplicable",
        "$n.remainingMonthsRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "remainingPctRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.remainingMonths",
        {
          "int": "100"
        },
        "$in.leaseMonths"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "remainingPct",
      "op": "logic.if",
      "args": [
        "$n.diploApplicable",
        "$n.remainingPctRaw",
        {
          "int": "0"
        }
      ]
    }
  ],
  "outputs": [
    {
      "id": "totalRent",
      "ref": "$n.totalRent",
      "type": "money"
    },
    {
      "id": "aar",
      "ref": "$n.aar",
      "type": "money"
    },
    {
      "id": "exempt",
      "ref": "$n.exempt",
      "type": "boolean"
    },
    {
      "id": "overFourYears",
      "ref": "$n.overFourYears",
      "type": "boolean"
    },
    {
      "id": "dutyBase",
      "ref": "$n.dutyBase",
      "type": "money"
    },
    {
      "id": "stampDuty",
      "ref": "$n.stampDuty",
      "type": "money"
    },
    {
      "id": "depositAmount",
      "ref": "$n.depositAmount",
      "type": "money"
    },
    {
      "id": "upfrontCash",
      "ref": "$n.upfrontCash",
      "type": "money"
    },
    {
      "id": "tenantPays",
      "ref": "$n.tenantPays",
      "type": "money"
    },
    {
      "id": "landlordPays",
      "ref": "$n.landlordPays",
      "type": "money"
    },
    {
      "id": "diploApplicable",
      "ref": "$n.diploApplicable",
      "type": "boolean"
    },
    {
      "id": "diploMinStayMonths",
      "ref": "$n.diploMinStayMonths",
      "type": "integer"
    },
    {
      "id": "earliestExitMonths",
      "ref": "$n.earliestExitMonths",
      "type": "integer"
    },
    {
      "id": "remainingMonths",
      "ref": "$n.remainingMonths",
      "type": "integer"
    },
    {
      "id": "remainingPct",
      "ref": "$n.remainingPct",
      "type": "integer"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "stampDuty",
          "upfrontCash"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "chart"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "SG-STAMP-3000-12M",
      "SG-STAMP-3000-24M",
      "SG-STAMP-4000-36M",
      "SG-STAMP-3000-60M-CAP",
      "SG-STAMP-80-12M-EXEMPT",
      "SG-STAMP-100-10M-ANNUALIZED-TAXABLE",
      "SG-STAMP-84-1M-MIN-DUTY",
      "SG-STAMP-3100-12M-FLOOR"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
