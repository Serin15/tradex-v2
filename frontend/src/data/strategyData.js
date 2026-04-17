// src/data/strategyData.js
// Bazat pe fișierele ICT, SMC, S&D, Price Action, Wyckoff

export const FRAMEWORKS = [
  "ICT (Inner Circle Trader)",
  "SMC (Smart Money Concepts)",
  "Supply & Demand",
  "Price Action",
  "Wyckoff",
  "Custom / Alta",
];

export const STRATEGY_DATA = {

  "ICT (Inner Circle Trader)": {
    description: "Liquidity → Structure → Displacement → PD Array → Entry",
    bias_timeframes: ["Monthly", "Weekly", "Daily", "4H", "1H", "15min", "5min", "1min"],
    key_levels: [
      "Daily High", "Daily Low",
      "PDH (Previous Day High)", "PDL (Previous Day Low)",
      "Weekly High", "Weekly Low",
      "Asia High", "Asia Low",
      "NWOG (New Week Opening Gap)", "NDOG (New Day Opening Gap)",
      "EQH (Equal Highs)", "EQL (Equal Lows)",
      "Dealing Range High", "Dealing Range Low",
    ],
    confluences: {
      "Market Structure": [
        "BOS (Break of Structure)",
        "CHoCH (Change of Character)",
        "MSS (Market Structure Shift)",
        "Displacement",
        "External Range Liquidity",
        "Internal Range Liquidity",
      ],
      "Liquidity": [
        "BSL Sweep (Buy Side Liquidity)",
        "SSL Sweep (Sell Side Liquidity)",
        "Liquidity Grab",
        "Stop Hunt",
        "Engineered Liquidity",
        "Inducement",
      ],
      "PD Arrays": [
        "FVG (Fair Value Gap)",
        "IFVG (Inverse FVG)",
        "Order Block (OB)",
        "Mitigation Block",
        "Breaker Block",
        "Rejection Block",
        "Propulsion Block",
        "BPR (Balanced Price Range)",
        "Volume Imbalance",
        "CE (Consequent Encroachment)",
      ],
      "Premium / Discount": [
        "Discount Array (Buy Zone)",
        "Premium Array (Sell Zone)",
        "Equilibrium (50%)",
      ],
      "Sessions & Timing": [
        "London Killzone",
        "New York Killzone",
        "London Close Killzone",
        "Silver Bullet Setup",
        "Judas Swing",
        "Asian Session Range",
      ],
    },
    entry_types: [
      "OTE (Optimal Trade Entry)",
      "FVG Entry",
      "OB Entry",
      "Breaker Entry",
      "Mitigation Entry",
      "Turtle Soup",
      "ICT Entry Pattern (MSS + FVG)",
    ],
    session_checks: [
      "Daily Bias definit",
      "London a luat lichiditate",
      "Direcție NY așteptată",
      "Killzone activ",
      "Asia range definit",
      "Weekly Bias aliniat",
    ],
    behavior_tags: [
      "FOMO", "Revenge trading", "Overtrade",
      "Early exit", "No SL", "Moved SL",
      "Disciplinat", "Plan respectat", "Patient entry",
      "Waited confirmation", "Sized up"
    ],
  },

  "SMC (Smart Money Concepts)": {
    description: "Liquidity → Structure → Inducement → Displacement → PD Array → Entry",
    bias_timeframes: ["Weekly", "Daily", "4H", "1H", "15min", "5min"],
    key_levels: [
      "Daily High", "Daily Low",
      "Weekly High", "Weekly Low",
      "EQH (Equal Highs)", "EQL (Equal Lows)",
      "Dealing Range High (DRH)", "Dealing Range Low (DRL)",
      "HTF Swing High", "HTF Swing Low",
    ],
    confluences: {
      "Market Structure": [
        "BOS (Break of Structure)",
        "CHoCH (Change of Character)",
        "MSS (Market Structure Shift)",
        "HH / HL (Uptrend)",
        "LH / LL (Downtrend)",
        "Displacement",
      ],
      "Liquidity": [
        "BSL Sweep (Buy Side Liquidity)",
        "SSL Sweep (Sell Side Liquidity)",
        "EQH Sweep", "EQL Sweep",
        "Liquidity Grab",
        "Stop Hunt",
        "Inducement",
        "Internal Liquidity",
        "External Liquidity",
      ],
      "PD Zones": [
        "FVG (Fair Value Gap)",
        "IFVG (Inverse FVG)",
        "Order Block (OB)",
        "Breaker Block",
        "Mitigation Block",
        "Imbalance (IMB)",
        "Inefficiency",
      ],
      "Premium / Discount": [
        "Discount Zone (Buy)",
        "Premium Zone (Sell)",
        "Equilibrium (50%)",
      ],
      "Timing": [
        "London Killzone",
        "NY Killzone",
        "HTF Bias aliniat",
      ],
    },
    entry_types: [
      "OB Entry",
      "FVG Entry",
      "Mitigation Entry",
      "Breaker Entry",
      "OTE Entry",
      "Retracement Entry",
      "Continuation Entry",
    ],
    session_checks: [
      "HTF Bias definit",
      "Liquidity sweep confirmat",
      "CHoCH prezent",
      "London sesiune activă",
      "NY sesiune activă",
    ],
    behavior_tags: [
      "FOMO", "Revenge trading", "Overtrade",
      "Early exit", "No SL", "Moved SL",
      "Disciplinat", "Plan respectat", "Patient entry",
      "Waited CHoCH", "Sized up"
    ],
  },

  "Supply & Demand": {
    description: "HTF level → Structure → Fresh zone → Liquidity context → Entry",
    bias_timeframes: ["Monthly", "Weekly", "Daily", "4H", "1H", "15min"],
    key_levels: [
      "HTF Supply Zone", "HTF Demand Zone",
      "Weekly High", "Weekly Low",
      "Daily High", "Daily Low",
      "Range High", "Range Low",
      "EQH (Equal Highs)", "EQL (Equal Lows)",
    ],
    confluences: {
      "Zone Type": [
        "Fresh Demand Zone",
        "Fresh Supply Zone",
        "Original Demand",
        "Original Supply",
        "Untested / Unmitigated Zone",
        "HTF Demand (Higher Timeframe)",
        "HTF Supply (Higher Timeframe)",
      ],
      "Zone Formation": [
        "RBR (Rally Base Rally)",
        "DBR (Drop Base Rally)",
        "DBD (Drop Base Drop)",
        "RBD (Rally Base Drop)",
        "Strong Impulse Move",
        "Clean Departure",
        "Narrow Base",
        "Imbalance created",
      ],
      "Zone Quality": [
        "No retest (Fresh)",
        "Strong momentum departure",
        "Multiple timeframe confluence",
        "Institutional candle",
        "High volume zone",
      ],
      "Liquidity Context": [
        "BSL Sweep",
        "SSL Sweep",
        "Stop Hunt înainte de zonă",
        "Liquidity grab",
      ],
      "Premium / Discount": [
        "Discount Zone (buy)",
        "Premium Zone (sell)",
        "Equilibrium",
      ],
    },
    entry_types: [
      "Touch Entry (first touch)",
      "Confirmation Entry (rejection candle)",
      "Limit Order Entry",
      "Mitigation Entry",
      "Retest Entry",
      "Continuation Entry",
    ],
    session_checks: [
      "HTF zone identificată",
      "Zone fresh / netestat",
      "Direcție clară definită",
      "Impulse move prezent",
    ],
    behavior_tags: [
      "FOMO", "Revenge trading", "Overtrade",
      "Early exit", "No SL", "Moved SL",
      "Disciplinat", "Plan respectat",
      "Waited zone touch", "Fresh zone only"
    ],
  },

  "Price Action": {
    description: "Structure + Candlestick patterns — fără indicatori",
    bias_timeframes: ["Weekly", "Daily", "4H", "1H", "15min", "5min"],
    key_levels: [
      "Support major", "Resistance major",
      "Previous High", "Previous Low",
      "Swing High", "Swing Low",
      "Breakout Level",
      "Daily High", "Daily Low",
    ],
    confluences: {
      "Market Structure": [
        "HH (Higher High)",
        "HL (Higher Low)",
        "LH (Lower High)",
        "LL (Lower Low)",
        "Uptrend confirmat",
        "Downtrend confirmat",
        "Sideways / Range",
      ],
      "Candlestick Patterns": [
        "Pin Bar (Bullish)",
        "Pin Bar (Bearish)",
        "Bullish Engulfing",
        "Bearish Engulfing",
        "Doji la nivel cheie",
        "Inside Bar",
        "Rejection Candle",
        "Breakout Candle",
      ],
      "Strategii": [
        "Break & Retest",
        "Support/Resistance Bounce",
        "Trend Continuation",
        "Trend Reversal",
        "Fake Breakout (False Break)",
      ],
      "Niveluri": [
        "La Support",
        "La Resistance",
        "La Previous High/Low",
        "La Swing High/Low",
      ],
    },
    entry_types: [
      "Market Order la confirmare",
      "Limit la retest",
      "Break & Retest Entry",
      "Bounce Entry",
    ],
    session_checks: [
      "Trend principal identificat",
      "Nivel cheie confirmat",
      "Pattern complet formate",
      "Volum confirmat (opțional)",
    ],
    behavior_tags: [
      "FOMO", "Revenge trading", "Overtrade",
      "Early exit", "No SL", "Moved SL",
      "Disciplinat", "Waited confirmation",
      "Clean setup only", "Plan respectat"
    ],
  },

  "Wyckoff": {
    description: "Accumulation/Distribution → Spring/Upthrust → Test → SOS/SOW → Entry",
    bias_timeframes: ["Monthly", "Weekly", "Daily", "4H", "1H"],
    key_levels: [
      "Preliminary Support (PS)",
      "Selling Climax (SC)",
      "Automatic Rally (AR)",
      "Secondary Test (ST)",
      "Range High", "Range Low",
      "Creek (resistance line)",
      "Ice (support line)",
    ],
    confluences: {
      "Accumulation": [
        "Spring (fake breakdown)",
        "Test of Spring",
        "Sign of Strength (SOS)",
        "Last Point of Support (LPS)",
        "Accumulation faza completă",
      ],
      "Distribution": [
        "Upthrust (fake breakout)",
        "Sign of Weakness (SOW)",
        "Last Point of Supply (LPSY)",
        "Distribution faza completă",
        "UTAD (Upthrust After Distribution)",
      ],
      "Events cheie": [
        "Preliminary Support (PS)",
        "Selling Climax (SC)",
        "Automatic Rally (AR)",
        "Secondary Test (ST)",
        "Markup phase",
        "Markdown phase",
      ],
      "Liquidity (implicit)": [
        "Stop Hunt (Spring/Upthrust)",
        "Smart money absorption",
        "Manipulation phase",
      ],
    },
    entry_types: [
      "LPS Entry (Long)",
      "LPSY Entry (Short)",
      "Spring Entry",
      "SOS Breakout Entry",
      "Retest after markup",
    ],
    session_checks: [
      "Faza Wyckoff identificată",
      "Spring / Upthrust confirmat",
      "Volume analysis aliniat",
      "HTF cycle definit",
    ],
    behavior_tags: [
      "FOMO", "Revenge trading", "Overtrade",
      "Early exit", "No SL", "Moved SL",
      "Disciplinat", "Waited Spring test",
      "Plan respectat", "Patient entry"
    ],
  },

  "Custom / Alta": {
    description: "Strategie personalizată — adaugă propriile confluențe",
    bias_timeframes: ["Daily", "4H", "1H", "15min"],
    key_levels: [],
    confluences: { "Confluențe custom": [] },
    entry_types: [],
    session_checks: [],
    behavior_tags: [
      "FOMO", "Revenge trading", "Overtrade",
      "Early exit", "No SL", "Disciplinat", "Plan respectat"
    ],
  },
};
