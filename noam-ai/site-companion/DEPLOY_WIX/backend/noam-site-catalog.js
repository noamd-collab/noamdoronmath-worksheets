/** Verified page catalog. Do not replace this object with an empty list. */
export const catalog = {
  "contractVersion": 1,
  "sourceOfTruth": {
    "path": "index.html",
    "authoritative": true,
    "note": "index.html DATA / SEARCH_TERMS / BASE / VIEWER remain the live source of truth. This JSON is a generated contract for a future Headless frontend and must be regenerated after catalog edits."
  },
  "config": {
    "pdfBase": "https://www.noamdoronmath.co.il/_files/ugd/d8e7ad_",
    "viewer": {
      "enabled": true,
      "path": "worksheet-viewer-noam.html"
    },
    "levels": [
      {
        "key": "a",
        "label": "רמה א׳",
        "cssClass": "lvl--a"
      },
      {
        "key": "b",
        "label": "רמה ב׳",
        "cssClass": "lvl--b"
      },
      {
        "key": "c",
        "label": "רמת מצוינות",
        "cssClass": "lvl--c"
      },
      {
        "key": "c2",
        "label": "מצוינות 2",
        "cssClass": "lvl--c"
      }
    ],
    "defaults": {
      "oneLabel": "דף יחיד — כל הרמות"
    },
    "elementaryGrades": [
      1,
      2,
      3,
      4,
      5,
      6
    ],
    "middleGrades": [
      7,
      8,
      9
    ],
    "gradeNames": {
      "1": "כיתה א׳",
      "2": "כיתה ב׳",
      "3": "כיתה ג׳",
      "4": "כיתה ד׳",
      "5": "כיתה ה׳",
      "6": "כיתה ו׳",
      "7": "כיתה ז׳",
      "8": "כיתה ח׳",
      "9": "כיתה ט׳"
    },
    "gradeEmojis": {
      "1": "🎈",
      "2": "🧮",
      "3": "✏️",
      "4": "📐",
      "5": "📊",
      "6": "🚀",
      "7": "🧭",
      "8": "🧪",
      "9": "🎯"
    },
    "trackGroups": [
      "r9jan",
      "r9nov",
      "r9oct",
      "r9sep"
    ],
    "noamPrefixFallback": {
      "7": {
        "16": "G7-T16"
      },
      "8": {
        "1": "G8-T01",
        "26": "G8-T35",
        "34": "G8-T26",
        "35": "G8-T27",
        "56": "G8-T56",
        "57": "G8-T57",
        "58": "G8-T58",
        "59": "G8-T59",
        "60": "G8-T60"
      },
      "9": {
        "22": "G9-T16"
      }
    }
  },
  "icons": {
    "analytic": "<path d=\"M5.5 3v16h16\"/><path d=\"M9 15l8-7\"/><circle cx=\"9\" cy=\"15\" r=\"1.6\"/><circle cx=\"17\" cy=\"8\" r=\"1.6\"/>",
    "angle": "<path d=\"M4.5 19h15M4.5 19L16 6.5\"/><path d=\"M10.5 19a6.5 6.5 0 0 0-2.2-4.8\"/>",
    "arrowbox": "<rect x=\"11\" y=\"6\" width=\"9.5\" height=\"12\" rx=\"2\"/><path d=\"M2.5 12H8M5.5 9l2.8 3-2.8 3\"/>",
    "arrowr": "<path d=\"M3.5 12h13M12 7l5 5-5 5M3.5 7h5M3.5 17h5\"/>",
    "avg": "<path d=\"M6 20v-6.5M12 20V8M18 20v-9.5\"/><path d=\"M3 12.5h18\" stroke-dasharray=\"3 2.6\"/>",
    "axes": "<path d=\"M5.5 3v16h16\"/><path d=\"M3 5.5L5.5 3 8 5.5M19 16.5L21.5 19 19 21.5\"/>",
    "bars": "<path d=\"M6 20v-7.5M12 20V6.5M18 20v-10M3 20h18\"/>",
    "book": "<path d=\"M12 5.5C10 4 7 3.5 4 3.5v15c3 0 6 .5 8 2 2-1.5 5-2 8-2v-15c-3 0-6 .5-8 2z\"/><path d=\"M12 5.5v15\"/>",
    "box_eq": "<rect x=\"3.5\" y=\"7\" width=\"8\" height=\"10\" rx=\"1.5\"/><path d=\"M15 10h5.5M15 14h5.5\"/>",
    "braces": "<path d=\"M9 4C7 4 7.5 7 7.5 9s.3 3-2.5 3c2.8 0 2.5 1 2.5 3S7 20 9 20M15 4c2 0 1.5 3 1.5 5s-.3 3 2.5 3c-2.8 0-2.5 1-2.5 3s.5 5-1.5 5\"/>",
    "branch": "<path d=\"M3.5 12H10M10 12l6-5M10 12l6 5\"/><circle cx=\"18.5\" cy=\"6.5\" r=\"1.6\"/><circle cx=\"18.5\" cy=\"17.5\" r=\"1.6\"/>",
    "bridge": "<path d=\"M3 17.5h18M6.5 17.5v-4a5.5 5.5 0 0 1 11 0v4\"/><path d=\"M9.5 17.5v-2.6M14.5 17.5v-2.6M12 17.5v-3.5\"/>",
    "bulb": "<path d=\"M12 3a6 6 0 0 0-3.8 10.6c.9.8 1.3 1.7 1.3 2.9h5c0-1.2.4-2.1 1.3-2.9A6 6 0 0 0 12 3z\"/><path d=\"M9.5 19.5h5M10.5 22h3\"/>",
    "checklist": "<path d=\"M4 6.5h3.5M4 12h3.5M4 17.5h3.5M11 5.5l1.8 1.8 3.7-3.8M11 12h9M11 17.5h9\"/>",
    "circle": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 12h8.5\"/>",
    "clipboard": "<rect x=\"5\" y=\"4.5\" width=\"14\" height=\"16.5\" rx=\"2\"/><path d=\"M9.5 4.5h5V7h-5z\"/><path d=\"M8.5 12h7M8.5 16h4.5\"/>",
    "clipcheck": "<rect x=\"5\" y=\"4.5\" width=\"14\" height=\"16.5\" rx=\"2\"/><path d=\"M9.5 4.5h5V7h-5z\"/><path d=\"M8.5 13.5l2.8 2.8 4.7-5.6\"/>",
    "clock": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7v5l3.5 2\"/>",
    "cross2": "<path d=\"M4 17.5L20 6M4 7l16 10.5\"/><circle cx=\"12\" cy=\"12\" r=\"1.9\"/>",
    "cube": "<path d=\"M4 8.5l8-4.5 8 4.5v7l-8 4.5-8-4.5z\"/><path d=\"M4 8.5l8 4.5 8-4.5M12 13v7\"/>",
    "cycle": "<path d=\"M7 8a6.5 6.5 0 0 1 10.5 1.5M17 16a6.5 6.5 0 0 1-10.5-1.5\"/><path d=\"M17.5 5.5v4h-4M6.5 18.5v-4h4\"/>",
    "cyl": "<ellipse cx=\"12\" cy=\"6\" rx=\"7\" ry=\"2.8\"/><path d=\"M5 6v11.5c0 1.6 3.1 2.9 7 2.9s7-1.3 7-2.9V6\"/>",
    "dashrect": "<rect x=\"4\" y=\"6\" width=\"16\" height=\"12\" rx=\"1\" stroke-dasharray=\"3.2 3\"/>",
    "dice": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"3.5\"/><circle cx=\"9\" cy=\"9\" r=\"1.3\"/><circle cx=\"15\" cy=\"9\" r=\"1.3\"/><circle cx=\"9\" cy=\"15\" r=\"1.3\"/><circle cx=\"15\" cy=\"15\" r=\"1.3\"/>",
    "divide": "<circle cx=\"12\" cy=\"5.5\" r=\"1.4\"/><line x1=\"4.5\" y1=\"12\" x2=\"19.5\" y2=\"12\"/><circle cx=\"12\" cy=\"18.5\" r=\"1.4\"/>",
    "dots2": "<path d=\"M5.5 3v16h16\"/><path d=\"M8 16L19 6\"/><circle cx=\"8\" cy=\"16\" r=\"1.8\"/><circle cx=\"15.2\" cy=\"9.4\" r=\"1.8\"/>",
    "factor": "<path d=\"M8 5C5.5 8 5.5 16 8 19M16 5c2.5 3 2.5 11 0 14\"/><circle cx=\"12\" cy=\"12\" r=\"1.7\"/>",
    "flask": "<path d=\"M10 3.5h4M11 3.5V9l-4.8 8.6A2 2 0 0 0 8 20.5h8a2 2 0 0 0 1.8-2.9L13 9V3.5\"/><path d=\"M8.2 15.5h7.6\"/>",
    "frac": "<path d=\"M6 12h12\"/><circle cx=\"12\" cy=\"6.8\" r=\"2.1\"/><circle cx=\"12\" cy=\"17.2\" r=\"2.1\"/>",
    "gridlines": "<path d=\"M5.5 3v16h16\"/><path d=\"M10 5v12M5.5 9.5h14\"/>",
    "gridrect": "<rect x=\"4\" y=\"6\" width=\"16\" height=\"12\"/><path d=\"M4 12h16M12 6v12\"/>",
    "kite": "<path d=\"M12 3l6 7.5L12 21l-6-10.5z\"/><path d=\"M12 3v18M6 10.5h12\"/>",
    "linear": "<path d=\"M5.5 3v16h16\"/><path d=\"M8 17L20 6.5\"/>",
    "lshape": "<path d=\"M4 4h9.5v6.5H20V20H4z\"/>",
    "lt": "<path d=\"M17.5 5.5L7 12l10.5 6.5\"/>",
    "machine": "<rect x=\"8\" y=\"7\" width=\"8\" height=\"10\" rx=\"2\"/><path d=\"M2.5 12H8M16 12h5.5\"/>",
    "magnify": "<circle cx=\"10.5\" cy=\"10.5\" r=\"6\"/><path d=\"M15 15l6 6\"/>",
    "map": "<path d=\"M3.5 5.5l5.5-2 6 2 5.5-2v15l-5.5 2-6-2-5.5 2zM9 3.5v15M15 5.5v15\"/>",
    "median": "<circle cx=\"4.5\" cy=\"12\" r=\"1.4\"/><circle cx=\"9\" cy=\"12\" r=\"1.4\"/><circle cx=\"13.7\" cy=\"12\" r=\"2.6\"/><circle cx=\"19.5\" cy=\"12\" r=\"1.4\"/>",
    "medtri": "<path d=\"M12 4l9 15H3z\"/><path d=\"M12 4v15\"/>",
    "mirror": "<path d=\"M12 3v18\" stroke-dasharray=\"3 3\"/><path d=\"M8 7L4 12l4 5M16 7l4 5-4 5\"/>",
    "numline": "<line x1=\"2\" y1=\"12\" x2=\"22\" y2=\"12\"/><line x1=\"7\" y1=\"9\" x2=\"7\" y2=\"15\"/><line x1=\"12\" y1=\"9\" x2=\"12\" y2=\"15\"/><line x1=\"17\" y1=\"9\" x2=\"17\" y2=\"15\"/>",
    "parabola": "<path d=\"M4.5 4.5v15\"/><path d=\"M6 6c2.5 15 11.5 15 14 0\"/>",
    "parens": "<path d=\"M8.5 4C5.5 8 5.5 16 8.5 20M15.5 4c3 4 3 12 0 16\"/>",
    "percent": "<path d=\"M5.5 18.5l13-13\"/><circle cx=\"7.5\" cy=\"7.5\" r=\"2.6\"/><circle cx=\"16.5\" cy=\"16.5\" r=\"2.6\"/>",
    "pgram": "<path d=\"M7.5 6.5H21l-4.5 11H3z\"/>",
    "pie": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 12V3.5M12 12l6.2 5.5\"/>",
    "plusminus": "<path d=\"M8 4.5v7M4.5 8h7M13 16.5h7\"/>",
    "point": "<path d=\"M5.5 3v16h16\"/><circle cx=\"14\" cy=\"9.5\" r=\"2.2\"/>",
    "power": "<rect x=\"4\" y=\"9\" width=\"10\" height=\"10\" rx=\"1.5\"/><rect x=\"16\" y=\"4\" width=\"5\" height=\"5\" rx=\"1\"/>",
    "prism": "<path d=\"M8 15l4-8 4 8z\"/><path d=\"M8 15v4.5h8V15\"/>",
    "protractor": "<path d=\"M4 16a8 8 0 0 1 16 0z\"/><path d=\"M12 16v-5.5M7 16l1-2.5M17 16l-1-2.5\"/>",
    "pythag": "<path d=\"M5.5 19V6l13.5 13z\"/><path d=\"M5.5 14.5H10V19\"/>",
    "quadrants": "<path d=\"M12 2.5v19M2.5 12h19\"/><circle cx=\"17\" cy=\"7\" r=\"1.7\"/>",
    "range": "<path d=\"M3.5 12h17M3.5 12l3.2-3.2M3.5 12l3.2 3.2M20.5 12l-3.2-3.2M20.5 12l-3.2 3.2\"/>",
    "ratio": "<rect x=\"3.5\" y=\"6.5\" width=\"5.5\" height=\"11\" rx=\"1\"/><rect x=\"15\" y=\"6.5\" width=\"5.5\" height=\"11\" rx=\"1\"/><circle cx=\"12\" cy=\"9.5\" r=\"1.2\"/><circle cx=\"12\" cy=\"14.5\" r=\"1.2\"/>",
    "rect2": "<rect x=\"3.5\" y=\"6.5\" width=\"17\" height=\"11\"/><path d=\"M3.5 6.5l17 11M20.5 6.5l-17 11\"/>",
    "rhomb": "<path d=\"M12 3l8 9-8 9-8-9z\"/><path d=\"M12 3v18M4 12h16\"/>",
    "root": "<path d=\"M3 13.5l3.5 6L11 4.5h10\"/>",
    "ruler": "<g transform=\"rotate(-24 12 12)\"><rect x=\"2.5\" y=\"9\" width=\"19\" height=\"6\" rx=\"1.2\"/><path d=\"M7 9v2.8M11.5 9v2.8M16 9v2.8\"/></g>",
    "scale": "<path d=\"M12 4v13M6.5 7h11M6.5 7l-3.5 5.5h7zM17.5 7L14 12.5h7zM8.5 20h7\"/>",
    "slope": "<path d=\"M4 19L20 5.5\"/><path d=\"M4 19h7M11 19v-6\" stroke-dasharray=\"3 2.6\"/>",
    "speech": "<path d=\"M4 5h16v11h-9.5L6 20v-4H4z\"/>",
    "sq2": "<rect x=\"4\" y=\"10.5\" width=\"8\" height=\"8\"/><rect x=\"13.5\" y=\"4.5\" width=\"6\" height=\"6\"/>",
    "square2": "<rect x=\"4.5\" y=\"4.5\" width=\"15\" height=\"15\"/><path d=\"M4.5 4.5l15 15M19.5 4.5l-15 15\"/>",
    "star": "<path d=\"M12 3l2.6 5.5 6.1.8-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6L3.3 9.3l6.1-.8z\"/>",
    "steps": "<path d=\"M3 19.5h5v-4.5h5v-4.5h5V6h3.5\"/>",
    "syseq": "<path d=\"M4 7.5h7M4 11h7M13 13h7M13 16.5h7\"/>",
    "table": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"14\" rx=\"1\"/><path d=\"M3.5 10h17M9.5 5v14M15.5 5v14\"/>",
    "tag": "<path d=\"M3.5 12l8.5-8.5H20.5V11.5L12 20z\"/><circle cx=\"16.5\" cy=\"7.5\" r=\"1.6\"/>",
    "tally": "<path d=\"M5.5 5v14M9.5 5v14M13.5 5v14M17.5 5v14M3.5 16.5L19.5 7\"/>",
    "times": "<path d=\"M6 6l12 12M18 6L6 18\"/>",
    "trapez": "<path d=\"M8 6.5h8l4.5 11h-17z\"/>",
    "triangle": "<path d=\"M12 4l9.5 15.5H2.5z\"/>",
    "tridash": "<path d=\"M12 4l9 15H3z\"/><path d=\"M12 4v15\" stroke-dasharray=\"3 3\"/>",
    "tritick": "<path d=\"M12 4l8.5 15.5H3.5z\"/><path d=\"M6.8 11.5l2 1.4M17.2 11.5l-2 1.4\"/>",
    "twotri": "<path d=\"M8 5.5l5 8.5H3zM16 10l5.5 9.5H10.5z\"/>",
    "twotri2": "<path d=\"M9 12.5L12 7l3 5.5zM4.5 20L12 6.5 19.5 20z\"/>",
    "updown": "<path d=\"M8 4.5v15M8 4.5L5 7.5M8 4.5l3 3M16 19.5v-15M16 19.5l-3-3M16 19.5l3-3\"/>",
    "wave": "<path d=\"M3 15.5c2.5-8 5-8 7.5 0s5 6 7.5-2.5\"/>"
  },
  "searchTerms": {
    "1": {
      "2": "ספרות מספר עשרת יחידות",
      "3": "גדול קטן שווה השוואת מספרים סימן",
      "10": "סדרה חוקיות דפוס המשך תבנית",
      "13": "שוויון נעלם משוואה איזון",
      "15": "סנטימטר סרגל מדידה ארוך קצר",
      "17": "משולש מרובע מחומש משושה צלע קודקוד צורות",
      "18": "מרובע צלעות שוות מלבנים ריבועים",
      "20": "שעון מחוגים שעות זמן",
      "21": "דיאגרמת עמודות גרף טבלה איסוף מידע"
    },
    "2": {
      "3": "מאות עשרות יחידות ערך מקום",
      "5": "חיבור מאונך בטור אנכי",
      "6": "חיבור מאונך בטור אנכי המרה שארית",
      "12": "גרף עמודות דיאגרמה טבלה נתונים",
      "16": "לוח הכפל פעמים",
      "23": "סנטימטר מטר סרגל מדידה",
      "25": "שעון מחוגים דקות שעות",
      "26": "שבר חצאים רבעים חלקים שווים",
      "28": "קובייה תיבה גליל כדור משולש מרובע",
      "29": "שיקוף מראה סימטריה קו סימטריה"
    },
    "3": {
      "2": "אלף אלפים ערך מקום ספרות",
      "6": "חיבור מאונך בטור אנכי המרה",
      "7": "חיסור מאונך בטור אנכי פריטה",
      "11": "שבר מונה מכנה חלק שלם",
      "12": "זווית ישרה חדה קהה מד זווית",
      "14": "משולש מרובע מחומש משושה צלע קודקוד",
      "15": "היקף סכום צלעות",
      "16": "משולש שווה צלעות שווה שוקיים ישר זווית",
      "17": "ריבוע מלבן מעוין מקבילית טרפז מרובע צלעות מקבילות זוויות ישרות אלכסון",
      "19": "שעון דקות שניות קילוגרם גרם שקילה",
      "22": "סנטימטר מטר מילימטר קילומטר המרה",
      "25": "שקל אגורות מטבעות שטרות קנייה עודף"
    },
    "4": {
      "1": "רבבה מיליון ערך מקום מספרים גדולים",
      "3": "חיבור מאונך בטור אנכי המרה",
      "4": "חיסור מאונך בטור אנכי פריטה",
      "7": "כפל מאונך בטור דו ספרתי",
      "9": "חילוק ארוך שארית",
      "11": "שבר מונה מכנה שקילות",
      "13": "שברים שקולים הרחבה צמצום",
      "14": "מחלקים כפולות סימני התחלקות",
      "15": "ראשוני פריק פירוק לגורמים",
      "21": "מילימטר סנטימטר מטר קילומטר המרות",
      "22": "שטח היקף סמר מטר רבוע",
      "24": "קילוגרם גרם טון שעות דקות",
      "26": "שיקוף סיבוב קו סימטריה",
      "27": "זווית ישרה חדה קהה שטוחה מקבילים מאונכים",
      "28": "שווה צלעות שווה שוקיים ישר זווית חד זווית קהה זווית",
      "29": "דלתון טרפז מעוין מקבילית מלבן ריבוע הכלה מיון אלכסונים"
    },
    "5": {
      "7": "מונה מכנה חלק משלם",
      "9": "הרחבה צמצום שברים שקולים",
      "10": "מכנה משותף קטן ביותר",
      "13": "שבר מדומה מספר מעורב שלמים",
      "18": "דלתון טרפז מעוין מקבילית מלבן ריבוע משפחה הכלה",
      "19": "דלתון אלכסונים מאונכים חוצים תכונות מרובעים",
      "21": "קילוגרם גרם טון המרות",
      "25": "שטח היקף מטר רבוע",
      "27": "מקבילית בסיס גובה שטח",
      "28": "שבר עשרוני נקודה עשרונית",
      "29": "עשרוני חיבור חיסור",
      "30": "עשרוני כפל חילוק"
    },
    "6": {
      "2": "מכנה משותף שברים חיבור חיסור",
      "9": "שבר עשרוני נקודה עשרונית",
      "11": "פאה מקצוע קודקוד מנסרה פירמידה גליל",
      "12": "פריסה תלת ממד קובייה",
      "13": "שטח פנים פאות",
      "14": "נפח סמק מטר מעוקב",
      "15": "מיליליטר ליטר סמק מק קיבול נוזלים",
      "16": "דלתון טרפז מעוין מקבילית מלבן ריבוע הכלה מיון",
      "18": "אחוז שבר עשרוני המרה",
      "19": "אחוזים חישוב חלק מכמות",
      "20": "אחוז השלם הנחה התייקרות",
      "21": "יחס פרופורציה חלוקה",
      "22": "קנה מידה מפה שרטוט הקטנה הגדלה"
    },
    "7": {
      "1": "ערך מוחלט נגדי ציר",
      "6": "בסיס מעריך חזקה",
      "7": "רדיקל שורשים",
      "11": "מד זווית חדה קהה ישרה שטוחה",
      "13": "צמודות קודקודיות משלימות",
      "15": "שווה שוקיים שווה צלעות ישר זווית",
      "20": "קובייה נפח שטח פנים פאות",
      "27": "סיכוי מזל הגרלה קובייה מטבע",
      "41": "משפט פיתגורס ניצב יתר",
      "43": "היקף מצולעים",
      "44": "טרפז מקבילית בסיס גובה שטח",
      "46": "מנסרה נפח בסיס משולש",
      "47": "מנסרה שטח פנים מעטפת פריסה",
      "48": "סדרה סדרות דפוס תבנית איבר כללי המשך הסדרה כלל חוקיות"
    },
    "8": {
      "4": "יחס פרופורציה חלוקה",
      "5": "מפה שרטוט הקטנה הגדלה",
      "6": "אחוז שבר עשרוני המרה",
      "7": "מעמ ריבית הנחה התייקרות אחוזים",
      "8": "עלייה ירידה אחוז שינוי",
      "11": "משפט פיתגורס ניצב יתר",
      "13": "גליל מעטפת בסיס עיגול",
      "14": "גליל רדיוס נפח",
      "15": "חרוט קודקוד בסיס מעגל נפח",
      "18": "עיגול מגזרים אחוזים עוגה",
      "23": "ממוצע משוקלל",
      "28": "פיזור ערכים קיצוניים",
      "33": "מהירות דרך זמן מפגש",
      "40": "שווה שוקיים זוויות בסיס",
      "43": "יחס דמיון קנה מידה",
      "47": "נקודת חיתוך שתי משוואות גרפים",
      "54": "אלכסון תיבה מרחב",
      "65": "הוכחה חפיפה משפטי חפיפה טענה נימוק נתון משותף דף מסכם",
      "67": "סטטיסטיקה איסוף מידע סקר קריאת מידע שכיחות שכיחות יחסית טבלת שכיחות סימני ספירה דיאגרמת עמודות דיאגרמת קו פיקטוגרמה עוגה אחוזים",
      "68": "טרנספורמציה טרנספורמציות העתקה איזומטרית העתקות הזזה שיקוף סיבוב ציר שיקוף מרכז סיבוב צורות חופפות חפיפה שמירת אורכים וזוויות מערכת צירים"
    },
    "9": {
      "2": "פתיחת סוגריים כפל מקוצר",
      "3": "טרינום הפרש ריבועים גורם משותף",
      "4": "דלתון kite",
      "5": "רדיקל תחום הגדרה",
      "6": "פרבולה קודקוד ציר סימטריה נקודות אפס",
      "8": "שיפוע מרחק אמצע קטע משוואת ישר",
      "12": "פונקציות גרפים קריאת גרף",
      "13": "הכנה לתיכון יחידות לימוד 4 5 חזרה",
      "20": "מקביליות צלעות נגדיות אלכסונים",
      "21": "משולש משולשים מיוחדים שווה שוקיים שווה צלעות ישר זווית גיאומטריה חזרה מכיתה ז",
      "22": "מעוינים אלכסונים מאונכים",
      "23": "ריבועים מעוין מלבן מקביליות אלכסונים",
      "39": "טרפז בסיסים שוקיים שווה שוקיים ישר זווית שטח היקף",
      "44": "דו איבר דו־איבר דו-איבר ריבוע דו איבר ריבוע סכום ריבוע הפרש נוסחאות כפל מקוצר נוסחות פתיחת סוגריים פישוט ביטויים",
      "45": "הפרש ריבועים נוסחאות כפל מקוצר נוסחות מכפלת סכום והפרש פירוק לגורמים ריבועים אלגברה",
      "46": "דלתון צלעות סמוכות אלכסון ראשי קודקוד ראש שטח היקף",
      "47": "משוואות רציונליות שברים אלגבריים מכנה משתנה פירוק מכנים תחום הצבה קבילות פתרונות פסילת פתרון מכנה משותף",
      "48": "משולש ישר זווית התיכון ליתר חצי היתר אמצע היתר משפט הפוך מרובעים מלבן מערכת צירים",
      "49": "משוואות מכנה מספרי מכנים מספריים מכנה משותף משוואות עם שברים כפל במכנה המשותף משוואה ממעלה ראשונה סימן חיסור לפני שבר משוואות מיוחדות ט מצומצמת מסלול מצומצם ינואר",
      "50": "ישרים מקבילים מקבילות זוויות מתאימות זוויות מתחלפות משפט הפוך תנאי להקבלה ישר חותך המרחק בין ישרים מקבילים הוכחת הקבלה",
      "51": "זוויות חד צדדיות חד־צדדיות חד-צדדיות סכום 180 ישרים מקבילים ישר חותך בדיקת הקבלה משוואה",
      "52": "אוריינות מתמטית משימות אוריינות משימה אוריינית מודל מתמטי הקשר מציאותי השוואת מחירים תעריף שטח פיתגורס משוואה ריבועית החלטה",
      "53": "אחוזים אחוז ערך האחוז חלק מהשלם החלק היחסי השלם מהחלק טבלת אחוזים הגדלה באחוזים הקטנה באחוזים הנחה התייקרות אחוז שינוי מכפיל מע״מ שינויים עוקבים הנחות עוקבות מחיר מקורי אחוזים בחיי היומיום ט מצומצמת מסלול מצומצם נובמבר"
    }
  },
  "grades": [
    {
      "grade": 1,
      "label": "כיתה א׳",
      "emoji": "🎈",
      "groups": [
        {
          "key": "num",
          "label": "מספרים ומנייה",
          "reducedProgram": false
        },
        {
          "key": "addsub",
          "label": "חיבור וחיסור",
          "reducedProgram": false
        },
        {
          "key": "think",
          "label": "חשיבה, דפוסים ושוויון",
          "reducedProgram": false
        },
        {
          "key": "word",
          "label": "בעיות מילוליות",
          "reducedProgram": false
        },
        {
          "key": "geo",
          "label": "גיאומטריה ומדידות",
          "reducedProgram": false
        },
        {
          "key": "data",
          "label": "נתונים",
          "reducedProgram": false
        }
      ],
      "topics": [
        {
          "id": 1,
          "title": "מונים בלי לפספס",
          "group": "num",
          "icon": "tally",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "3b7080759e5240fe8f7faa8e0e261084",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "93024cad97864567b17f16023aec04ed",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "aa53193933054f77939bc8349c748461",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 2,
          "title": "קוראים כותבים ומייצגים עד 100",
          "group": "num",
          "icon": "star",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "565d8a7618b148619387c3132bb74c4d",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "e955cca812d1457eb75d2c88b3a852e0",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "cb0711433bac40efa0c2fdf8a1d705a6",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 3,
          "title": "סדר שכנים והשוואה",
          "group": "num",
          "icon": "lt",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "087677099c724f8abcc48834af6a5ee2",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "e5fb1788eebf4454af724db1134864ee",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "1284b66742884f629e4ab6a692fad4f7",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 4,
          "title": "מרכיבים ומפרקים עד 10",
          "group": "addsub",
          "icon": "branch",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "1eb6198dbf4f45df9cb7a0727a87aa82",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "7def3a0c711240ff9040ab12d0a175a5",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "b82e06e37d6347ba9894733742f7ed3a",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 5,
          "title": "חיבור בתחום 10",
          "group": "addsub",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "8482661bf8064a19825e8433087b86df",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "5e45520af87542ed8fe6bd954ec62e1d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "86fee50806ab4f2bb085a2874548e622",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 6,
          "title": "חיסור בתחום 10",
          "group": "addsub",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "1696192f5f054d5e853fcaee49e1500b",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "6fe74bdf0cc74ef1839970e06dbe683f",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "52bf36b6b0c34c0b94f390c623010a55",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 7,
          "title": "בונים 20 דרך 10",
          "group": "addsub",
          "icon": "star",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "d8a231ad5afa45998b0a22498216a4c8",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0dbf6ebd9d444700a077f9e2d5bd599e",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "9aac4b55e7524b429cb7d222dda40612",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 8,
          "title": "חיבור בתחום 20",
          "group": "addsub",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "b3d2659bb61b410ea9a5e23c8ddfa705",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "25b115607d574d89b99d5e41a67c5d18",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "0741b30f161245b79fcaf13dd8c87892",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 9,
          "title": "חיסור בתחום 20",
          "group": "addsub",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "f488deb2d20440fe94ede20dec685858",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0d6aa328c2e74cc798ae04eb9c6301cf",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c656760c7d4449b6acb2fb6463bb719d",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 10,
          "title": "שוויון נעלם והשוואת תרגילים",
          "group": "think",
          "icon": "scale",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "e34e62a0e28d41749baa3c91c228bc24",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "7365ed0dcf294b1db773cc5e49b4fe04",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "b249e11faa6a4d3bb433ee85e0c071c6",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 11,
          "title": "דפוסים וסדרות",
          "group": "think",
          "icon": "steps",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "fa4a852d28a2413194e3df3b911ae62e",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "ac4e8a55534a44a9a7bb55002c61a59f",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "cb6081f38fc843d9a0808ef67dda7b5f",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "elementary-20261108-r1",
          "editions": [
            {
              "editionId": "elementary-20261108-r1",
              "label": "דפים חדשים · נובמבר 2026",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "cb81533917ab49d88b6e14c6bc68d0a1",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "answerMapSha256": "645598314808993a3341574051416f2b7de9d230dd3b3584087decec4cc7af62",
                  "canonicalSourceSha256": "61b3fe2508ef04e0e1712d3bb18cb179628a36e785c97613cf4b920bbf95a117",
                  "hintsBundleSha256": "8e125a56fd806ce00688ddaede0c5e0dd0dc86fbf832bbbcb78c3ee19532436f",
                  "learningId": "g1-t11-a-e-elementary-20261108-r1",
                  "manifestSha256": "9202203d5d49b6fac332e1067e9b707a53fe841cae7fc61075fe2eb100b041c4",
                  "pdfSha256": "f1488a871aab2c4a97892f2e08da6340b29b98a1065103a80ce75d5e683ab995",
                  "revision": 1,
                  "wordSourceSha256": "5ac3f25f21ec10877a6bed86a5c7277615c0dd13e3d1e260140c9989db949653",
                  "worksheetId": "elm-20261107-g1-s11-A"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "16ca1c287f1744c996b0bad5151e7865",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "answerMapSha256": "f0f150cd777b8ca4b4f099aeb0670c6ba8709cad485705163b84b59bd14ae179",
                  "canonicalSourceSha256": "a914f8509e4c5bcd56d8dbf666a9991c607fd5bfd0c7095544e428de4fdd7021",
                  "hintsBundleSha256": "ea1c3e00f3d267d2eebd5c97f63fa07ea970024ac7ac1c0534a8a2c4227b7433",
                  "learningId": "g1-t11-b-e-elementary-20261108-r1",
                  "manifestSha256": "ed0f99c992c1c663ef6c08b7152410900863dafabe5b1e0b4f60eb68a6745cf3",
                  "pdfSha256": "bf8e50c3a7f4f5d9738e52eca80fecd36a8ff6bdf9cc41a6a0402cd1482365f8",
                  "revision": 1,
                  "wordSourceSha256": "b458b0801aa19cf465cfddfa49cd5ff2a8eeb813e5344baa33a86945db26ddf6",
                  "worksheetId": "elm-20261107-g1-s11-B"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "34814b941b9340df94756a092cfed368",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "answerMapSha256": "c6ae90dfd293f02b25de80278bcfb13bfaf653746ee1faa3d8d57f22579c97c7",
                  "canonicalSourceSha256": "c3da9823d433701efd35509fe34a2349fbfb6d4fe6972f18fd0684a67de777f7",
                  "hintsBundleSha256": "ddd32d7d190b3450ffa9891623f835f852a3f1fc3a367e17dcdef752209a47cb",
                  "learningId": "g1-t11-c-e-elementary-20261108-r1",
                  "manifestSha256": "16b36fba9eef20efde2e11cc71362e2a7556c95677073ca6cf05950100e1e6b0",
                  "pdfSha256": "264cd122086bf226449ab64c058e9af1a8d21980debee0efcedf90660604cc3d",
                  "revision": 1,
                  "wordSourceSha256": "8357d0055fdac840e571a2ecc8087026142b302b08c1c493be88f6b92acb37ab",
                  "worksheetId": "elm-20261107-g1-s11-E"
                }
              ],
              "routing": {
                "resolvedNoamPrefix": "G1-T11",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "cb81533917ab49d88b6e14c6bc68d0a1",
                  "pb": "16ca1c287f1744c996b0bad5151e7865",
                  "pc": "34814b941b9340df94756a092cfed368"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 12,
          "title": "חוקרים את לוח המאה",
          "group": "num",
          "icon": "table",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "a7a85defdc5446cf9680b0876360dd78",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "77167bf796284fc2a9c7c5b2b32c9b8f",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "aec3c001aced4b7ca67f4e5d07bed89d",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "elementary-20261108-r1",
          "editions": [
            {
              "editionId": "elementary-20261108-r1",
              "label": "דפים חדשים · נובמבר 2026",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "9a279a181d1d4d148d93df41e46f1984",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "answerMapSha256": "4320db3212a58811b76a1f899f0c25fbbef32fe6c938f5bd7eef2411250ab728",
                  "canonicalSourceSha256": "9ecf1cdb1f6823fe3398440bcd874d829249e581634f1cfd1e591688ed8f959c",
                  "hintsBundleSha256": "65655f1ad7d0531550708f3e0ad5d97dda4c810b05a1e6854eb351a565975871",
                  "learningId": "g1-t12-a-e-elementary-20261108-r1",
                  "manifestSha256": "61e085d5f38dd531fe89c878428d8d1f450e9b7d39a6128abf4f1d456eece4d2",
                  "pdfSha256": "cec66e5f0f05a9f8bda6618d96759d2b050fe23a96cc8600c05d0656e5f1fe95",
                  "revision": 1,
                  "wordSourceSha256": "f5219001da3de6a16edb8d1f9687c0a62c8ed8b2effa729b932aa310a07cd052",
                  "worksheetId": "elm-20261107-g1-s12-A"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "9c3e2de09eb14a69834b11472d89a37d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "answerMapSha256": "07d1b42ec13e44699173d154106de544c0b8cef115ef9692415cb83725b74cbd",
                  "canonicalSourceSha256": "dfe61e54b402e9af235b68721334b797aafd59a503eafd39d7d31457a509212d",
                  "hintsBundleSha256": "80c3cc79e8ddc795cdc742c9da6f083734c7eb12ca874f2886f2c1c528599b77",
                  "learningId": "g1-t12-b-e-elementary-20261108-r1",
                  "manifestSha256": "c772e9a4a3b1c7954f612ff2ba9fd953eaa31ea7b7c802b45166a949e5806bb1",
                  "pdfSha256": "a98bc90bcf79e93e7ff62bacf1077f3a1777d8b1b5d764b4837f7a23d95241a3",
                  "revision": 1,
                  "wordSourceSha256": "edb870751a83553f0ecd7142f300e984339b6066b2a606d917439dfb9d741986",
                  "worksheetId": "elm-20261107-g1-s12-B"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "1cc8c56846c24a9cabd3f9868739410b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "answerMapSha256": "446ef7b0cea6d2ffec28ee9a8d6aaed6ccbd075fbc91ef11928a5eab0936d069",
                  "canonicalSourceSha256": "5cd6d903dd375356ebf1739b141923679739184de63d6011be6dd17601e41b70",
                  "hintsBundleSha256": "eed5a1367176813eedcc14b2a8fc9113c76691b27c4ba120b83d3179b047ff01",
                  "learningId": "g1-t12-c-e-elementary-20261108-r1",
                  "manifestSha256": "8cd85ad02dc85ef31f2c1010f2bb3ef0225cfbd7496a322d8f78a42bb0a67aa4",
                  "pdfSha256": "aad9828bb8381f2e807b9f90847ea1bc655c755a54d0e7d8c18e9d367fd8251d",
                  "revision": 1,
                  "wordSourceSha256": "db47c36944e70af5e7a6d335f61773fe150fad0ca5d7e43c6ac8896add1322e3",
                  "worksheetId": "elm-20261107-g1-s12-E"
                }
              ],
              "routing": {
                "resolvedNoamPrefix": "G1-T12",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "9a279a181d1d4d148d93df41e46f1984",
                  "pb": "9c3e2de09eb14a69834b11472d89a37d",
                  "pc": "1cc8c56846c24a9cabd3f9868739410b"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 13,
          "title": "שרשראות ופירמידות מספרים",
          "group": "think",
          "icon": "steps",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "d9fd0dfdc28b4dbba0c299bb8aaa835a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4f950534797e45fc893d3122ef37df09",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a44d8a914a7944269031d386616d059e",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 14,
          "title": "בעיות מילוליות בציור ובמספר",
          "group": "word",
          "icon": "speech",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "993862a7e55342d38e89fd9cd322dfcf",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "82a5fb61ee63421c95ecdce03e96eade",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "d5150d40761143e29f4ca6498dd15c27",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "elementary-20261108-r1",
          "editions": [
            {
              "editionId": "elementary-20261108-r1",
              "label": "דפים חדשים · נובמבר 2026",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "5fe0ad34a16546f98e1f511a2b2afcd0",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "answerMapSha256": "c3cf2f836e97774cdc5a02e87fd7d8cc53d3af96ea59dcd1eb344bcd39c14d06",
                  "canonicalSourceSha256": "0c52d1f36314199ec520bc0d4d30a546760e31113a2e6cfb4b6405ad1e105666",
                  "hintsBundleSha256": "77eddc155fedc561398c49672871cc6d450c2702eae67ed3984b618ae32b45d6",
                  "learningId": "g1-t14-a-e-elementary-20261108-r1",
                  "manifestSha256": "7f42ed741417092b5a2dff97cb1e0f1901daf92ff3b1525bf647ca9d043f6e2d",
                  "pdfSha256": "36545762f47fa85866d2db29f82186f63e02903a8f915a7922a61e6c90afb086",
                  "revision": 2,
                  "wordSourceSha256": "378a5fc2d3c10a8bfa04b1ab6f88a4359a892da9eadef567d121f7f305d0489b",
                  "worksheetId": "elm-20261108-g1-s14-A"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "301d25fcfea24443b10c3523018325ee",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "answerMapSha256": "414e32997ee3f58e8810239d7b1ef0b15e1ba757816f00b2091451af4c95f9aa",
                  "canonicalSourceSha256": "f34a9724c1e063e3721c6e5ed319995f54a81edef9af40cb7d0e94fce644851d",
                  "hintsBundleSha256": "a72ff4166cc50d55ffea2a9f95cae1d3c5854c06fbd1711766e5606ea26114b0",
                  "learningId": "g1-t14-b-e-elementary-20261108-r1",
                  "manifestSha256": "a1705c938005f560f87342c15e4251d0f8ad19bea23d2175ab22ad0705718565",
                  "pdfSha256": "ae12882001bcd236cd7e92450dce29a98df4d4f89a71da5eaa830b4313e7afa3",
                  "revision": 2,
                  "wordSourceSha256": "0c1cfafc14f1617895d058ccc76a0221cb900edf70f8023a5fc4a90eb8e050aa",
                  "worksheetId": "elm-20261108-g1-s14-B"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "8a546481dedc494c885a51438ae35a9e",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "answerMapSha256": "80193033075400f28fb017f0721c450b6399ccbb1e1f0e7e63eee7a850175946",
                  "canonicalSourceSha256": "d2e2d3805202537c8d70b0086d8b5b9baa98f561653391a3acaa232cc5f2d80c",
                  "hintsBundleSha256": "e076b5706cbebad0b576590aead5f50c637ff4e00d28bcd17a0898280ec7697a",
                  "learningId": "g1-t14-c-e-elementary-20261108-r1",
                  "manifestSha256": "3c0c75fc6548f21f9cd6bf7c6c43e62840f6e63f9a437769d69a25d7f38ff9b2",
                  "pdfSha256": "fe34d09f7019d06a581034107a1ad62c930e9dec698ee3cbbfa02032cf8473d0",
                  "revision": 2,
                  "wordSourceSha256": "a9e0ac747abc7a64875970640a7914adc16533c89f0780e0a4de53571ac83a8f",
                  "worksheetId": "elm-20261108-g1-s14-E"
                }
              ],
              "routing": {
                "resolvedNoamPrefix": "G1-T14",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "5fe0ad34a16546f98e1f511a2b2afcd0",
                  "pb": "301d25fcfea24443b10c3523018325ee",
                  "pc": "8a546481dedc494c885a51438ae35a9e"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 15,
          "title": "מודדים ומשווים אורך",
          "group": "geo",
          "icon": "ruler",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "27609e0a818e4734be2d91cf2256cdb8",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d9d3938fc7d94c4e844dee3c1631f42d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "56bd82d2c55e45ae8361dda997a8e5bc",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "elementary-20261108-r1",
          "editions": [
            {
              "editionId": "elementary-20261108-r1",
              "label": "דפים חדשים · נובמבר 2026",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "6920ccbcca894f70a973d483b5a1d916",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "answerMapSha256": "240a6ac10723b52d8b066d30efaf16b40ad58d6a978ebb5fdd2db0b9620acef2",
                  "canonicalSourceSha256": "6d6ed74947bfd29772999fb5aa44e143e5256cbcd097e6db86c633fd87efc77e",
                  "hintsBundleSha256": "23a2c7d76e77c4c7288abff2384ec0256f8b8e5addeb0683af46889e1f085895",
                  "learningId": "g1-t15-a-e-elementary-20261108-r1",
                  "manifestSha256": "fb86521bca9e6ef6b10fd6629d7d826e2442c8f16b34c218425c60e78b075ccb",
                  "pdfSha256": "1caec28dbacf63945ea9e24987cac006a6388efa2875f92a5ce76c42837b23ae",
                  "revision": 3,
                  "wordSourceSha256": "0ba0704913bf99a145c7643f8177d2ede5f683050da786fc58282d70f3746a3b",
                  "worksheetId": "elm-20261108-g1-s15-A"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "da7f75d49ec04350b839383439b2461e",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "answerMapSha256": "9dc88c98be405e55876e49a576cc3631a45d3bde110a6ec7ff3e9a90c46c0a13",
                  "canonicalSourceSha256": "f89edaf72f8f02460f9b1f5729c483f2906fcf78942374cda5a643f68c6b2001",
                  "hintsBundleSha256": "1ad3d538eb04bf37266c4d63a7afffe75294402dca2b90e80dbf7d43dbb85188",
                  "learningId": "g1-t15-b-e-elementary-20261108-r1",
                  "manifestSha256": "14411967db1da39eb5d6238a4f4c36f8c404367f4afa427a60821cdcf2d87d86",
                  "pdfSha256": "7e6eac1c6c05c4f4d589aef38fdd2673d877827168f8bebd145eeb0723ea8d49",
                  "revision": 3,
                  "wordSourceSha256": "bd17a5bb23b3c5cd925733ce00cb9d5bfe84ebbff60c74c7a4aa771a8945497e",
                  "worksheetId": "elm-20261108-g1-s15-B"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2140bfbfd1bf4e4e9e01c8965963bc31",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "answerMapSha256": "7f69d79bdd19d460cad3fc7cd2d26b72db2aad9bc4d1e7a01e2f207053718354",
                  "canonicalSourceSha256": "d0c5bda1ced84d29616ad45dc352129ee35506c971454377da9a5e7f42ce2720",
                  "hintsBundleSha256": "531f9f1f9431312f218fcae416bf4eaba579dff80e02f8a71541e15d24ff68ec",
                  "learningId": "g1-t15-c-e-elementary-20261108-r1",
                  "manifestSha256": "789c16b029d37cd8323e849ecceeaa5142636838519a50c7e88f7521f4709f17",
                  "pdfSha256": "b61e08f4af0afbb3fe9d978976f6bc3b0108454ce86c79156a56c8dc35634033",
                  "revision": 3,
                  "wordSourceSha256": "3d64ddf91ba07bf9d6b9978e1a15daf815f0a0a12e46413e8405f2ab5e240ed6",
                  "worksheetId": "elm-20261108-g1-s15-E"
                }
              ],
              "routing": {
                "resolvedNoamPrefix": "G1-T15",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "6920ccbcca894f70a973d483b5a1d916",
                  "pb": "da7f75d49ec04350b839383439b2461e",
                  "pc": "2140bfbfd1bf4e4e9e01c8965963bc31"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 16,
          "title": "קבוצות שוות וחיבור חוזר",
          "group": "addsub",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "f178d05de2aa4bb48cdb8366de692b22",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "6b04a93bef8048b9a3ede394c01b8c47",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "8450b90c1f314bf48b4262f4a5a4e948",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 17,
          "title": "מצולעים",
          "group": "geo",
          "icon": "pgram",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "e164f4a076a648ada3ee4da1440c5c90",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "b534b62f2e0e4a1197ac7fd27d2a7014",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "90a621ac2acd4e13972ff8d64a5cad58",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 18,
          "title": "ריבוע ומלבן",
          "group": "geo",
          "icon": "rhomb",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "8356de8c0bfe4b92937091bab7347a03",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "887a0729bda64d8d81eb1c033e4d167e",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "f54c90c36f054c3681381f178069f265",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 19,
          "title": "מרכיבים ומפרקים",
          "group": "addsub",
          "icon": "branch",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "7e0abedb940449d684f2af1ec1ca95a1",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4fae6c5d4ad54d97a52e3b25a12101f0",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "6ff20850f90b4006855b56f7e54c4c11",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 20,
          "title": "שעה שלמה",
          "group": "geo",
          "icon": "clock",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "8b8a3d3c0dd04a098a31beca631fbbc8",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "08619875e75949978a7a0117581e1768",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "ff7e1b534d2741bcb33afc310ba1b7ab",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 21,
          "title": "נתונים",
          "group": "data",
          "icon": "bars",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "8207640e48594b30866254ec1b4e53ed",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "b610f28362444d6486e866e3e18ff353",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "eb9ea1806b9e494ba835dc2f182d54bb",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 22,
          "title": "בעיות מילוליות פשוטות",
          "group": "word",
          "icon": "speech",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "3082fcf59c844db5aa87f427c956c921",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "9e8d4d3e97f2412988e5f8fed4039d04",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "4901e467c30a42f19490fad085c048b3",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 23,
          "title": "הרכבה ופירוק",
          "group": "addsub",
          "icon": "branch",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "aacbfd9b229a481a856213a019590f82",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "201acd73177e4dc69dd7ebdc10303a1e",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "daa26ec41a8e4045848e7210b4490984",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        }
      ]
    },
    {
      "grade": 2,
      "label": "כיתה ב׳",
      "emoji": "🧮",
      "groups": [
        {
          "key": "num",
          "label": "מספרים עד 1000",
          "reducedProgram": false
        },
        {
          "key": "addsub",
          "label": "חיבור וחיסור",
          "reducedProgram": false
        },
        {
          "key": "muldiv",
          "label": "כפל וחילוק",
          "reducedProgram": false
        },
        {
          "key": "think",
          "label": "דפוסים, חשיבה וסיכום",
          "reducedProgram": false
        },
        {
          "key": "word",
          "label": "בעיות מילוליות וכסף",
          "reducedProgram": false
        },
        {
          "key": "frac",
          "label": "שברים ראשונים",
          "reducedProgram": false
        },
        {
          "key": "meas",
          "label": "מדידות וזמן",
          "reducedProgram": false
        },
        {
          "key": "geo",
          "label": "גיאומטריה",
          "reducedProgram": false
        },
        {
          "key": "data",
          "label": "נתונים",
          "reducedProgram": false
        }
      ],
      "topics": [
        {
          "id": 1,
          "title": "חוזרים להרכבות 10 ו־20",
          "group": "num",
          "icon": "branch",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "93ebe0eb0303457bb305b41577498037",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "f7e8186f8f934bf6afd41a28b8e762de",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "56dd1fc5347943b48fea991334b4d940",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 2,
          "title": "עשרות ויחידות בתחום 100",
          "group": "num",
          "icon": "table",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5d590fa4720448a7b3020a2256cac55c",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "f260e9f8518c40969d687883f88e31e7",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "e7a4d6dd428a4d618c9c132abd0b6689",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 3,
          "title": "סדר השוואה וישר מספרים",
          "group": "num",
          "icon": "numline",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "3454a93cf2d14ccc99cf653701b897bd",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "311e3ef7d6d74e22a102045f10f4bb61",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "16a9ca02cc94415fbdae558f32332987",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 4,
          "title": "מוסיפים עשרות ומפרקים מספרים",
          "group": "addsub",
          "icon": "branch",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "b9e00c1b0fca4672aeb0447a937888c8",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "6c9e22dc5d4648a29e0bdb675c73bd1f",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "64bb3b9026a54e5cbf378e653861c44b",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 5,
          "title": "חיבור דו־ספרתי ללא המרה",
          "group": "addsub",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "1c5c6d9ccd0d434699e29fc589e19d56",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "47d4638e1a904015b1d8f724681bb799",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c15da48ebb3f4a6ea3737c71c20810f2",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 6,
          "title": "חיבור דו־ספרתי עם המרה",
          "group": "addsub",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "89d6ffb21a134d319ead83904817acb5",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "e1fd4ea38ff24d3abba2e16411388444",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c761f8d29d3d412b99c7e11044807c9c",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 7,
          "title": "חיסור דו־ספרתי ללא פריטה",
          "group": "addsub",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "01acfa2796fb419e98f1c557afcf5ad6",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "15bc7f5e05714c4ea42d97638371fac3",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "79e33ab35ac14f7c89703b88304565c3",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 8,
          "title": "חיסור דו־ספרתי עם פריטה",
          "group": "addsub",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c01401da7a404a8eba3bb017352f9940",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "eeb6f6ef08274bce9df4e9863ac5a7c4",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "efc337091f534ebb81808317094acfe4",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 9,
          "title": "אסטרטגיות חישוב אומדן ופיצוי",
          "group": "addsub",
          "icon": "magnify",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "fc252874db8c4b6a9e6339b6cea3f3ea",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "2e0c66dfae8b4fffa2e7f0df40507b23",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "925868b9f4b940898274eba615f23668",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 10,
          "title": "שוויון ומספר חסר",
          "group": "addsub",
          "icon": "scale",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "932ac8f7a0b446dc8f3054082f99af68",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "5c4668e01a434b9bb6ee2c05060901d1",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "d03912693f984e9ba2bc8d7cbba998b5",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 11,
          "title": "בעיות מילוליות וכסף",
          "group": "word",
          "icon": "tag",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "185b6b6898fa493fbe033dcb450ba2a1",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "e7d34c800da64904913891d951abc08f",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "f0322f3b96534e008538a9b9c2287fa8",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 12,
          "title": "קוראים טבלה ודיאגרמת עמודות",
          "group": "data",
          "icon": "bars",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "06d904d53a9c4d3194b7cc763ccb4447",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "b8166c63691f4eacb6111a57a2edea1f",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "743ea1ca16d146f887ce0ddd3f703ef6",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 13,
          "title": "מאות עשרות ויחידות",
          "group": "num",
          "icon": "table",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "7a1677cade96484e9e99a12cd8a22d7a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "96210fe573df48cc9403e182900b67a7",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "ea729112623947438f48fc3e3b982219",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 14,
          "title": "ממיינים ומשווים מספרים עד 1000",
          "group": "num",
          "icon": "lt",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "a5cb541e565b4dba8c36a1f8865344dc",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "14892443cd424d4d884c9e11104cce63",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "8e0207e52c854a6a95418b1353587174",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 15,
          "title": "מספרים עד 1000",
          "group": "num",
          "icon": "numline",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "451e1aaba1cd4811a3929697d2049b4a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d30a41993b3b43d7a382a5014f19b9b1",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "2752eeb577bf476dbf0c67b4c58928d6",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 16,
          "title": "כפל קבוצות שוות ומערכים",
          "group": "muldiv",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "48ecf4e316e14ab185bcbf726f86a09f",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "b980f7718c5a417aa47d45fdfb5b1116",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "29f03da2ae744fb8bcc2c2f8a5f0bfc3",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 17,
          "title": "חילוק להכלה",
          "group": "muldiv",
          "icon": "divide",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c4014a193c9a4e77ba34755ff95b71d3",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d7ccca4dfca9496fa61581c7db5201f7",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "9b30a9dde8a54935a7f928d804158983",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 18,
          "title": "חילוק לחלקים שווים",
          "group": "muldiv",
          "icon": "divide",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "1946612fd6794dbbb514c8f97edea75b",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "85ff43db693a4fdd8d6f785619a52558",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "2d947122f72744a2b3c3eb5057bb0ba1",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 19,
          "title": "משפחת כפל וחילוק",
          "group": "muldiv",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "f2439d1ce90d4c2a87485dfc534bb79e",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "ef4ab672a58642ecb2a323e4c08de80c",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "9b384b81ac59432382296203e0478944",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 20,
          "title": "פי בקבוצות שוות",
          "group": "muldiv",
          "icon": "star",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "f5d3a7e9b364436897f87f030dc92259",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4db357775cc94905a844a1ea64a8b28b",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a067bf391896471bb199868cba1a9a2f",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 21,
          "title": "זוגי אי־זוגי וסדרות א׳",
          "group": "think",
          "icon": "steps",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "2113855c96244de6bf59a91f7f931b49",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "9e43bc9407354193a8f413f0fc742d01",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "ca3da8674b8c4315af973bc4f9fe76f6",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 22,
          "title": "זוגי אי־זוגי וסדרות ב׳",
          "group": "think",
          "icon": "steps",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "dde8aeeba45c4601a2b01c386a200df2",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "ef35e8bd27eb48cea6c76d479ce01e57",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "31c30b40f55d44efb4804bd12e4b52f8",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 23,
          "title": "מדידת אורך",
          "group": "meas",
          "icon": "ruler",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "08a221fcde964d8dbb1350eeeebe1c36",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "a7e163c12aef42feb8628ce01ee1b91f",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "322f4b74298d496b827e204fd7edc69f",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 24,
          "title": "בעיות מילוליות וכסף פשוט",
          "group": "word",
          "icon": "tag",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "23aa357184e44b7d91e784ad87fba10c",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4994bc3777ef4ddd82f21d455a0cd2f5",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "63bed16964274aba8c5111993c682513",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 25,
          "title": "שעון ומשך זמן",
          "group": "meas",
          "icon": "clock",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "ad0473bbbd944ae59bc60449928df6d1",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "f03eaeae9bf943cd968c931139c2fcff",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "09ed723fa5b34bfca4d4124d31e23cf7",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 26,
          "title": "חצי ורבע",
          "group": "frac",
          "icon": "pie",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "d7896eb1f13b4184b6a3e96ae9535ccc",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "a74254204af944e88c91aed72daa6de8",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "b8cc96b907a344e1816b13b8f660cf7e",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 28,
          "title": "צורות וגופים לא אותו דבר",
          "group": "geo",
          "icon": "prism",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "01b8d86f2f174d18bbd0e95951e2bc5b",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "00c0c9f4dfec435782b4a9b3c0ea9148",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c0129c9cdcbe4107930bc784dcf9b7b5",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 29,
          "title": "סימטרייה שיקופית אינטואיטיבית",
          "group": "geo",
          "icon": "mirror",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c0c8fae7f9324aa7841a177a50d116d7",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4093188d300f4529acccd64aeb2d0b52",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c23f3e4b17864cb7ba5c4191fe31df70",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 30,
          "title": "סיכום מספרים פעולות וייצוגים",
          "group": "think",
          "icon": "numline",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "6b04b33cf8d345ba80609603df46135c",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "92c54eeada9747f8bdcd2d4d5dbff37b",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c78d2c887e5f48a9bed79c237a138328",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        }
      ]
    },
    {
      "grade": 3,
      "label": "כיתה ג׳",
      "emoji": "✏️",
      "groups": [
        {
          "key": "num",
          "label": "מספרים וערך מקום",
          "reducedProgram": false
        },
        {
          "key": "ops",
          "label": "חיבור וחיסור בטור",
          "reducedProgram": false
        },
        {
          "key": "muldiv",
          "label": "כפל וחילוק",
          "reducedProgram": false
        },
        {
          "key": "frac",
          "label": "שברים",
          "reducedProgram": false
        },
        {
          "key": "word",
          "label": "בעיות מילוליות",
          "reducedProgram": false
        },
        {
          "key": "geo",
          "label": "גיאומטריה",
          "reducedProgram": false
        },
        {
          "key": "meas",
          "label": "מדידות, היקף וכסף",
          "reducedProgram": false
        },
        {
          "key": "data",
          "label": "נתונים",
          "reducedProgram": false
        }
      ],
      "topics": [
        {
          "id": 1,
          "title": "ערך מקום",
          "group": "num",
          "icon": "table",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "66ff70bda98c40d4a27be64f6351d21f",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "a53c73dd570241fa86392f06b42036e8",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "0c52fba6ca724f3ba8cf7347e1a06913",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 2,
          "title": "שכנים וישר מספרים",
          "group": "num",
          "icon": "numline",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "2f85744f4f5b4fd3aaef823b399099a3",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4d5649341a3c43e788bd828961fd1dda",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "24aebdcd8b344b14bd27b9c4cb441325",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 3,
          "title": "סדרות ואיתור טעות",
          "group": "num",
          "icon": "steps",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c74090e51f8747bdb43cba6c9690ce73",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "7e2b555b1e7044aaa81d5661db940da0",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "f7215421b05142288d9480138282d7e1",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 4,
          "title": "אל הרבבה",
          "group": "num",
          "icon": "table",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "07c4554866c94e1c8d161431c5b2c146",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "7779f3290cce45bf89d246941a821aaa",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "8a2718a7bd0c4e01a7900013b4ad3876",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 5,
          "title": "אומדן באמצעות מספרים קרובים",
          "group": "num",
          "icon": "magnify",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "63cd209d97604f10941ce63115d8d0e5",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4e226ab096ab4f22a1019bc81e542401",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "4d27373122ac435c86b829cce5b42eb5",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 6,
          "title": "חיבור בטור עם המרה",
          "group": "ops",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "0069f3da129040e9a2b13485e509a63f",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4472f21222ff44e7adb3aa5cefa91435",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "d01624a6c4fa4e90a28b931d857d3c9d",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 7,
          "title": "חיסור בטור עם פריטה",
          "group": "ops",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "df720cd2c2ef44f585c82442de7d976e",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "16d2f551bfa24240b2bb8df966c39684",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "22813f57f1034c7b80df73e6e9496470",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 8,
          "title": "בעיות מילוליות",
          "group": "word",
          "icon": "speech",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "d20fd2994fe64cd3997be592ef561653",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "52340dcb35954cc8bdfe933387bf16e1",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "1296a0ef1ab440d68f1e3c9e10425c97",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 9,
          "title": "כפל עובדות ומבנים",
          "group": "muldiv",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "48426185c96d4a0ca1006f514d155757",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0d6297f14d4149e2b2e2e2bc67b386c4",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "fc80e342c58e4cb2b154216fd3095612",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 10,
          "title": "חילוק והקשר ההפוך לכפל",
          "group": "muldiv",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "3f0c8c1007de4a3f8443c1533db78c27",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "aed63e1684d245c19ec6f26ee9c550ee",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "ef2518919d284820a6f47041cbdebbd8",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "elementary-20261108-r1",
          "editions": [
            {
              "editionId": "elementary-20261108-r1",
              "label": "דפים חדשים · נובמבר 2026",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3d7563584d774bf5958dc6a37ef7e210",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "answerMapSha256": "3b7d24f4da278393fec608d6dc5d48e145632fda11560de1fca4a24153cfd48b",
                  "canonicalSourceSha256": "8acf4dad1c99e84040e0ffa8425dbb9da0432df1c4bc2aff84c0046d62ce9377",
                  "hintsBundleSha256": "57e076922bcff037b30941171d88fe9be6442bea07f28dc0c788f7a1746be62f",
                  "learningId": "g3-t10-a-e-elementary-20261108-r1",
                  "manifestSha256": "6a3702bc59d0de8401446d2b5044303c39d3608fa0767840970aa6b4b8162e4b",
                  "pdfSha256": "465f369f94f96bb086ee8a65be928f5d0397f9320ab8fbfa2da95999685002e3",
                  "revision": 3,
                  "wordSourceSha256": "906b97630b2be8113cf78c0d4e77d25e0bb66bfed4fe32c14b71e5755c6d0a98",
                  "worksheetId": "elm-20261107-g3-s10-A"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "564222bbdc3647a4bc21798f16ff02ac",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "answerMapSha256": "43d72fbb8bc4578529e00931becb186b4181e82ee65a038ea367595cf18150e8",
                  "canonicalSourceSha256": "b37fcf9c65a58da388ffc67161c238032dab2ccba5f6465045229a18b6cdbb0f",
                  "hintsBundleSha256": "4b9da3033d202a3ae2b0d09cf527555924f4a94411ac1bd3e3a0f6b054944421",
                  "learningId": "g3-t10-b-e-elementary-20261108-r1",
                  "manifestSha256": "78cc884c3a9e2ec90c6ec286bb59003abea980efaa5c7352475f087f06854f0c",
                  "pdfSha256": "d27d4edc45cff1236e78bae852fc93a8514768453be692216e39ac7d60b1bd2e",
                  "revision": 3,
                  "wordSourceSha256": "cee46575e214771d36d5109e352916be7c10be0e5fae84f290f4d7f37d9bdf2e",
                  "worksheetId": "elm-20261107-g3-s10-B"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "66b5182b8be74070b1b22b9d393b9b1c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "answerMapSha256": "b47ccb0e27a82c006e83bbc843cb95ba138102827fc8d671581d1d3b5e48ecc6",
                  "canonicalSourceSha256": "1d48ff6376dd4b69183d60ddc53c9eafaab70c493cb8816487d191589d9ec671",
                  "hintsBundleSha256": "fc6fb768c094c56d93c3a170bb4c2d1b773832e422fbef17e388eb0788dc34e7",
                  "learningId": "g3-t10-c-e-elementary-20261108-r1",
                  "manifestSha256": "8f069c076ca1788273157e2d369d883e2d9a4b95882fd302125ab77fa907ece8",
                  "pdfSha256": "12569b36605cffc24ccfc8d4d72fd28f5072eebe385d07cc9f4d42b381d8df89",
                  "revision": 2,
                  "wordSourceSha256": "6337b2c05656bf38688c2a1ba6fe72aacaae94909f09a1116eaef8674e927458",
                  "worksheetId": "elm-20261107-g3-s10-E"
                }
              ],
              "routing": {
                "resolvedNoamPrefix": "G3-T10",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3d7563584d774bf5958dc6a37ef7e210",
                  "pb": "564222bbdc3647a4bc21798f16ff02ac",
                  "pc": "66b5182b8be74070b1b22b9d393b9b1c"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 11,
          "title": "שברי יחידה וחלק משלם",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "ce932ef443044f35a4c07f938bf954f0",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "a0977442f65941728bdbb3e5f0a2ce83",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "3d56bca1424241c29d27bdf2fda0daef",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 12,
          "title": "זווית וסוגי זוויות",
          "group": "geo",
          "icon": "angle",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "fc9ac60445034ae3b14df378e6f88c31",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "657a905ab8ff4bdeb6820b6c4aa3c7f2",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "b43f610e710e4cc8961cec0a70295b09",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 13,
          "title": "קווים וזוויות בצורות מוכרות",
          "group": "geo",
          "icon": "angle",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "9368ab7efd874203bf1b2af0a856095f",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "74f50f6482714a08b168c9cf6daf3243",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "723cb10975aa4de58d642aa1f33b0a1c",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 14,
          "title": "מצולעים צלעות וקודקודים",
          "group": "geo",
          "icon": "pgram",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "dce1ebf1e14541f58d5ada9918a1e97e",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "da60eb1557e04c9e88b767bfda4a7d12",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "933a9edea1c14d7995f78b7c6bc07ad6",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 15,
          "title": "היקף מצולעים",
          "group": "meas",
          "icon": "dashrect",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "378bef85fabb46fc8c43643a7cd359a6",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "a6a7a4b41ca44748aee41a0dd543af36",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "b9c3490dc28d40c984b3be67484b48d0",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 16,
          "title": "מיון משולשים",
          "group": "geo",
          "icon": "triangle",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "34fb40e50c854fabaa83199ca2df304a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "6a8bed02a0574351901c2e1c80b8f0a8",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "e98f0207a4f44047be6953d6d36fcbcc",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 17,
          "title": "מרובעים לפי תכונות",
          "group": "geo",
          "icon": "rhomb",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5c22657a94a742679fe08930f129e185",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "f47d2401257a4618966a8363e5c4d922",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "4bf8a12b04f54b3495a28c4eb7c59aa1",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 18,
          "title": "צורות על רשת בנייה ופירוק",
          "group": "geo",
          "icon": "lshape",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "021771df01a74ae9a428edb797bbb58d",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "2c26dd7de5934e5b968464339dc449f2",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c1285207887d425581319a8eaafcfbc5",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 19,
          "title": "מדידות זמן ומשקל",
          "group": "meas",
          "icon": "clock",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "a480f051c7344ba2ab8fd3935c09faa7",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "5bbc525274c241fcbe747582964ece8a",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "2e182f19f2c54e76beb131f96776c21e",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 20,
          "title": "קוראים דיאגרמה",
          "group": "data",
          "icon": "bars",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "0efc9bdb7f8c4350b067c45ae2f68a3e",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "bddfb8950fdd49ba9e5feb0a6fdbb672",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "e6fae3d718084454ba5a185b3a9f14a2",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 21,
          "title": "חילוק ובדיקה בכפל",
          "group": "muldiv",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "9d3d0401daa04cc3be88e8808c3b40e6",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "c42b75328efd445291200ee1d3863413",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "2eb3cb61a60c45b19ead8566f7935cd2",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 22,
          "title": "מדידות אורך ס״מ ומטר",
          "group": "meas",
          "icon": "ruler",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "6a67cc3a2dcb42fab7537202b29a38fb",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "757e3ad1371f4909b7db99e9bb7f3534",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "313a4acb03174a308c9ea36198767aec",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 23,
          "title": "בונים ומפרקים צורות",
          "group": "geo",
          "icon": "branch",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "0b994dcbd85348e7aba548cfa7415f4e",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "35dd261b6c684d30b0b0667430609c90",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "f2e2546357d7418e86517688f4aec048",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 24,
          "title": "אוספים נתונים",
          "group": "data",
          "icon": "bars",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "73ee7605ba8f442db3725b63eae596b0",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "3ee8b06ccfa6415ca9fc87eafa0cd2b1",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "6c93f766bbed4704b34ef616cf3b2281",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 25,
          "title": "כסף",
          "group": "meas",
          "icon": "tag",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "73a80adfc4224048a655c97968271658",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0cc40c26e42748188b1661bde49059f1",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "43edba2842ed4083ad4f6c847665c9b8",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        }
      ]
    },
    {
      "grade": 4,
      "label": "כיתה ד׳",
      "emoji": "📐",
      "groups": [
        {
          "key": "num",
          "label": "מספרים גדולים",
          "reducedProgram": false
        },
        {
          "key": "ops",
          "label": "חיבור וחיסור",
          "reducedProgram": false
        },
        {
          "key": "muldiv",
          "label": "כפל, חילוק וסדר פעולות",
          "reducedProgram": false
        },
        {
          "key": "frac",
          "label": "שברים והתחלקות",
          "reducedProgram": false
        },
        {
          "key": "geo",
          "label": "גיאומטריה",
          "reducedProgram": false
        },
        {
          "key": "meas",
          "label": "מדידות, שטח והיקף",
          "reducedProgram": false
        },
        {
          "key": "data",
          "label": "נתונים",
          "reducedProgram": false
        },
        {
          "key": "synth",
          "label": "סיכום",
          "reducedProgram": false
        }
      ],
      "topics": [
        {
          "id": 1,
          "title": "מספרים עד מיליון קריאה ופירוק",
          "group": "num",
          "icon": "table",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c16511e176924a3abe9e7a78d84282b6",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "fd79ec99777644aaaa82aca99741e72d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "3fddf5c02e2745eca67a93ac3e063172",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 2,
          "title": "סדר שכנים ועיגול בתחום המיליון",
          "group": "num",
          "icon": "magnify",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "d26febce53e54be6aeb8240f0b4905f1",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "ee9199cf8ed147cb88d0af902cc01eda",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "52fb4917a43c475abb8a2155fbec6ed5",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 3,
          "title": "חיבור רב־ספרתי בטור",
          "group": "ops",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "cde64aee2b8a41b09c97a2e926ed3c6f",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "bf1bdd58f069427096a5fcaac0963e2a",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "2a812c5935904d7c9192e3e6c51a85e1",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 4,
          "title": "חיסור רב־ספרתי בטור",
          "group": "ops",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "9db72eb2e73843ad883097dfe7052e88",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "e2a3037f4afe475bb4f5b5e36ba35b83",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "cc48ddaf044840aaa1e5416ad61b87da",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 5,
          "title": "אומדן ובעיות חיבור וחיסור כולל כסף",
          "group": "ops",
          "icon": "tag",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "e0e9707b398b44e2bc899bf2b408d49e",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "13de751b05d54280890a64d482642333",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "69f8cea0ad6a40d993ce9a57021065a8",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 6,
          "title": "חוקי פעולות וכפל בעשרות שלמות",
          "group": "muldiv",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "6c79037d21dd4fe99490ff36f872648a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "c22a0ce64c4e49e7b3750e7646e34b07",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "4a466ab88c3944018b9320d87f205120",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 7,
          "title": "סדר פעולות חשבון",
          "group": "muldiv",
          "icon": "parens",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "8e770368a7e24c6c8324edd1883a798e",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "c7b4c06938c4452ab3dd6c437cc4f02b",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "8f879a4de7ae40c3a8a95b01cc4228b0",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 8,
          "title": "חוק הפילוג ומכפלות חלקיות",
          "group": "muldiv",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "072388651e114a7db4521b071b3090b0",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "5c95fe7a3cef46dc96cd171898e33e05",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "8fde5d2774f849bab4c8176a77594451",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 9,
          "title": "כפל רב־ספרתי",
          "group": "muldiv",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "4fb55b64601c4b39a715cd10d9d8fd19",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "38d3852173d642e195771f0bfc4466c2",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "1a157b4d67f64b21aa0662fb413ffe3c",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 10,
          "title": "חילוק ארוך ושארית",
          "group": "muldiv",
          "icon": "divide",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "cd932c0513b24262873c39811d9ba7ee",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "53c57aa1d85f45288d4ffe7e2bb11636",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "008d194c4d044e529b83263797f12111",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 11,
          "title": "שבר ייצוגים ושמות שקולים",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "3b791261d41b449ba45a234b5294483d",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "5609e8d80c0b43a2bdaaebb90c5f76f8",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "6f03feb428164154b271cd13b1ca2513",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 12,
          "title": "שברים על ישר והשוואה",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c4ade11dcb7e42d6987b3eabd71308ad",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "ed260cae5fdb4600a39d200f780df02e",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a406072c341a415a8c124b6e3f926e57",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 13,
          "title": "שברים שקולים ייצוגים השוואה וישר מספרים",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "de12590ded914d43befe73a56d895911",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "9c51d628e5bf4f80867f11dd880056b7",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "8b48931495a047dda84f77d29f1a57cb",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 14,
          "title": "התחלקות וגורמים",
          "group": "frac",
          "icon": "factor",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "36a5228a38944129bdce2e255d85173f",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "2f33fa07b41046d095b12eab168d75c8",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "7fd0038b766a4bc9b2fbfd051384e10a",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 15,
          "title": "מספרים ראשוניים ופריקים",
          "group": "frac",
          "icon": "factor",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "fe8c1a1691db42189124f2752c9f3f3b",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "60965c8bfc754177a0450b2520a86f5c",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "2d7676a1741748bba7e52986d7d25810",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 16,
          "title": "מקבילים ומאונכים בצורות",
          "group": "geo",
          "icon": "lshape",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "2dd7240572dc41e3a320d6ab258c53aa",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "edf4cee1f5d44bab92eeed9302bd122e",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "889384e085ab494789e861613537fb2f",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 17,
          "title": "מצולעים ואלכסונים",
          "group": "geo",
          "icon": "pgram",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "0bea028f4c2f48e68b0f9ccd4d346af4",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "7349dbab99604336bb5fca936829ca64",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "5ca4a4392fc84c9496fc7e2fdbbc14da",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 18,
          "title": "מלבנים ריבועים ויחסי הכלה",
          "group": "geo",
          "icon": "ratio",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c9ba5991de514567a44f08062a908023",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "42e3101305374c1890f9f10d550b13ca",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "b2701fb979b145818365c44a71d09015",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 19,
          "title": "סוגי זוויות",
          "group": "geo",
          "icon": "angle",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "e878b597f9a74401987780ff36935b80",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d3b1fd9ed32a4c8192201c136c708120",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "6315abb98cd443d99574fc98ddadeb4c",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 20,
          "title": "מיון משולשים",
          "group": "geo",
          "icon": "triangle",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "716d152915294437b1348099f1333305",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "2f51d11167664fa8ac6e27cba9863e6d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "12e990a6cb384855965c63e8d7233698",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 21,
          "title": "יחידות אורך והמרות",
          "group": "meas",
          "icon": "ruler",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "d8fe9431a9a4441cbff7804ca36bb39a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "7f133278fe38497884f68569c5e4451d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "01facc4c8984418f95f7cacd383627ff",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 22,
          "title": "שטח והיקף של מלבן וריבוע",
          "group": "meas",
          "icon": "gridrect",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c902d595f9ce4449bdf568984b0c0484",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "2dfc0404b46f4e02981de187d7eedd46",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "7e7c36bd45ec4b75bb1fe791a3056c2e",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 23,
          "title": "שטח והיקף של צורות מורכבות",
          "group": "meas",
          "icon": "gridrect",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "a06f892b214b4bbd9f2670e17390ac43",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d427fe58f1c6442eaa54ad127c1675d8",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "9a4a52fdde994bc09ed26d64f1a60e91",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 24,
          "title": "זמן ומשקל המרות ויישום",
          "group": "meas",
          "icon": "clock",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "8f1a456bddbf4da1823d873cadd80bc0",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "e3ee1aa0fb95439e8e113026676b5c90",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "88febedf1f964eef9bb04ad189ada3d4",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 25,
          "title": "דיאגרמות ומסקנות",
          "group": "data",
          "icon": "bars",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "22d109068cb64697aac959e4b8f9006c",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "357825c14da54b359435cc64150fa64b",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "69e5180c0bba4c138759dcee7ecff140",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 26,
          "title": "סימטריה שיקופית וסיבובית",
          "group": "geo",
          "icon": "mirror",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "f5b5667b73704755b1a658c7fa5b52fa",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "ba87adbaa6cf45d5bfe7580006620b0d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "7cd1538324c14ae9b73e98c493b847cf",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 27,
          "title": "זוויות וקווים במישור",
          "group": "geo",
          "icon": "angle",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "bb7ea15a7288433e8f20b3a761700082",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "97a78f8ad7e14537964b08fd496ca8ad",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "af8f6ce5baa34773873d858dfd9fe5ab",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 28,
          "title": "משולשים מיון ובנייה",
          "group": "geo",
          "icon": "triangle",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5794d9b0846c4859bfee8541e77ee3f6",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "474a51d8ec314fcf98a43d2c0bf49e91",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "ac71f6b3330444b3b1004cb82a889001",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 29,
          "title": "מרובעים תכונות מיון והכלה",
          "group": "geo",
          "icon": "rhomb",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "07de1dbfc6f644d7a25ca965d0e19cb2",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "2bb8285cc3e54277ab2f3be506f8291c",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "394f29b6dba242989bdadf18503f35df",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 31,
          "title": "דף סיכום אינטגרטיבי לכיתה ד׳",
          "group": "synth",
          "icon": "book",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "ef716fba16f84b7f9d31bd4a14f2eff5",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "92f2188824954405a7eb673878682c77",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "858f257962a94f04adf6327e7093592f",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        }
      ]
    },
    {
      "grade": 5,
      "label": "כיתה ה׳",
      "emoji": "📊",
      "groups": [
        {
          "key": "num",
          "label": "מספרים ופעולות",
          "reducedProgram": false
        },
        {
          "key": "frac",
          "label": "שברים",
          "reducedProgram": false
        },
        {
          "key": "dec",
          "label": "מספרים עשרוניים",
          "reducedProgram": false
        },
        {
          "key": "geo",
          "label": "גיאומטריה",
          "reducedProgram": false
        },
        {
          "key": "area",
          "label": "שטח והיקף",
          "reducedProgram": false
        },
        {
          "key": "meas",
          "label": "מדידות",
          "reducedProgram": false
        },
        {
          "key": "data",
          "label": "נתונים וחקר",
          "reducedProgram": false
        }
      ],
      "topics": [
        {
          "id": 1,
          "title": "תובנה מספרית כפל וחילוק בעשרות ומאות",
          "group": "num",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "279ea200737b44ea9acf275831d7d19c",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "7af64cc15ad24446a4537764553ecb79",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "567aa489fe4c40ed8563025260dfee0d",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 2,
          "title": "מספרים גדולים ערך מקום עיגול ואומדן",
          "group": "num",
          "icon": "magnify",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "4abf84de7ce24b71bf5e47603d0334d7",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "a213cee8e0a1449e901f12cc721a8e61",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a6558c915cca42309e2dd7e37909709f",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 3,
          "title": "כפל רב־ספרתי ובדיקת סבירות",
          "group": "num",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "082390d2a73b4c13a910df1551114223",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "7613788163e34cfdbdf102bb21d98087",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "34f133f69bdf4af0b504ae88a6106b2f",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 4,
          "title": "חילוק מאונך ושארית",
          "group": "num",
          "icon": "divide",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5eb8668453e84edf873af87c12dccec6",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "6f5d93961b5c4e93bdc2b418afd3f4eb",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "42701040b879426c943ea19441246e1b",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 5,
          "title": "גורמים ראשוניים ופריקים",
          "group": "num",
          "icon": "factor",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "9bc70aca2e45443ba589470f6b69dba5",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "01c53f1a499a4d418a5c4f7f80122151",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "15486a3c194d47019c50e32e5f34f62d",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 6,
          "title": "סדר פעולות תכנון ולא רק ביצוע",
          "group": "num",
          "icon": "parens",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "bf087bb730f3462fa6524835a8b516b7",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d52fa784e0bb409c8a4608fd9fb0122c",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "ce4e08353f4548ab9f4fe8d678664e99",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 7,
          "title": "חזרה על משמעות השבר וייצוגיו",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "cd700d350f67411a803741ae1e2dc9ec",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "972a0329aa4d422abeb985816a36db35",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "4b1967df36dc49db91ab058391ab8305",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 8,
          "title": "שברים על ישר והשוואה",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "10477353cde545bdba613b4c853a5a09",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "786fa82f879f42f9b6262b27b6fe60ac",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c279e6a077444ecdbe1d0d0b3e04acb3",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 9,
          "title": "הרחבה וצמצום שברים שקולים",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5dcead75ede34b7892fffdea2bb20087",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "cfc6da608a8d4950a8d479f387d89e04",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "bc001edd88854c548d59dbf87f19be35",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 10,
          "title": "מכנה משותף בחירה יעילה",
          "group": "frac",
          "icon": "star",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "1e4cc091f6fb4addb3084537871187e3",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "6a2abc6e28534321a3af4d7ada2b13d7",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "8768da1fb9c44b828daf3a58aeb1448b",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 11,
          "title": "חיבור וחיסור שברים במכנים שונים",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "bb0f9ce2918747a49111d8e944f55c97",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "047b3cf13c684c76a7a130f8e66a94e2",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "78519b006ef14eb08824825e7dc11888",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 12,
          "title": "חלק מכמות",
          "group": "frac",
          "icon": "star",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "65e887ce5770403abca2892741876bc4",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "22cbc9d3ac124e41abc40d0e762c3d27",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "e403744f65f64642aa9228e059ed6afb",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 13,
          "title": "שברים גדולים מ־1 ומספרים מעורבים",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "6e27197feecc46c3a901b89bd78d0798",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "196bae675c754d98af1a454966bf91ae",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "4b9d564658a847e19435a7d2a7658290",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 14,
          "title": "חיבור וחיסור מספרים מעורבים",
          "group": "frac",
          "icon": "plusminus",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "e5be02dde9a4485ea3cfd2977e5c4987",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d81a4bd4b7c34662a7a968ddb23831d5",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "60e91f28456d49cabe5bca5a95bf1cc2",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 15,
          "title": "השלמת שברים ופעולות הפוכות",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "8ce5045097ae4b5685a0ac5425e8fdca",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "e69b17161f424491ae34aeb24f225d1b",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "fa4391c3bd5d4dc2a8bbe59b4df98a6e",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 16,
          "title": "קריאת טבלאות וחישוב נתונים",
          "group": "data",
          "icon": "table",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "9f2d74bca9b74a22a17156cfcf2866ce",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "255386dbf0ee4256aed11861c856b27a",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a10761363a324da3874435f23c85b474",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 17,
          "title": "קריאת גרפים והשוואת נתונים",
          "group": "data",
          "icon": "bars",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5f00f26f765f48c091df28fa5389c229",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "56f620d49a0d42c78624e80386aea3e0",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c869e3f60ef44488ad751e95f32e8b0b",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 18,
          "title": "משפחת המרובעים ויחסי הכלה",
          "group": "geo",
          "icon": "ratio",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "f11e6c74021b42fbba74b9eba971af8d",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "eeea738783c04c01a14578a599a968a6",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "17be3972a889401091b468d8e5e04bf2",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 19,
          "title": "תכונות ואלכסונים במרובעים",
          "group": "geo",
          "icon": "rhomb",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "2f49fcbedaa34f1b9997341d7e077362",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "166f6c3d4124433788bae2e23819f9b0",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "4a4b639ca2fb4a2395cf6aef67d6e234",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 20,
          "title": "בניית צורות ומיון לפי תכונות",
          "group": "geo",
          "icon": "lshape",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "b305c04c17ad4ba4b7021b6be273ea87",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "fc7dc71e88f24a25bd9947a7ce052577",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "e20c9ddfd2dc4868a87eeb3cf3bd62cf",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 21,
          "title": "המרות יחידות ומדידת משקל",
          "group": "meas",
          "icon": "ruler",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "a016c68e75be4ee180c4d4c44d531e06",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "3aaf47cac9444a96969e48425ceee23a",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "9393231770ca4aceabbcc28b59498533",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 22,
          "title": "היקף יחידות וקווים מקבילים מאונכים",
          "group": "area",
          "icon": "dashrect",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "fa55e7cc520342109df6766b39fe126a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d5ee1fa37f0144aaaa3a3dfb9ba1b16a",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c3aeb7e6bf444fcea376c1ae3b13bb8e",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 23,
          "title": "גובה במשולש חד־זווית וישר־זווית",
          "group": "geo",
          "icon": "angle",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5faf61b196664f3bb38a3feadec6e1f9",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "f448dc893ff847feaf99370c191efcee",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c3ef78e93744461bb897d2013e39bd68",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 24,
          "title": "גובה במשולש קהה ובמקבילית",
          "group": "geo",
          "icon": "triangle",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "2896006711854b278551cbc6dfcb1324",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "34d92d0ef47a4fcba3787efe8ede83f2",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "b21a2953c0fd469d996f634046be8c63",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 25,
          "title": "שטח והיקף של מלבנים וריבועים",
          "group": "area",
          "icon": "gridrect",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "82731f6bb0ea47a1b634e947ae150a51",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "c02475c752324cf3a82e41bfa94b1f48",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "1761d0555172444085209da34f977922",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 26,
          "title": "שטח צורה מורכבת פירוק והרכבה",
          "group": "area",
          "icon": "branch",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "d26b17230aaa4eb9b98374c78ac96868",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d7bf6b38debf497880eb0cbe48b580b4",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "bd52f3b243d640d4aaaff6bd545875da",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 27,
          "title": "שטח מקבילית והקשר למלבן",
          "group": "area",
          "icon": "gridrect",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "37dab7d711124e378702a495eab046c8",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "5512b7ecabe44c5792de1a1a93f67d8a",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "b2bfaafd50d94895b6e06072540fccc9",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 28,
          "title": "מספרים עשרוניים ערך מקום וייצוגים",
          "group": "dec",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "1d9b2d11ec6e41b3b1c7233464e30413",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "7106b4638b2c4bb9b81b0fc668f898dd",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "afd18b2fd1434bcb92b39ae7a46ae8c1",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 29,
          "title": "משווים שברים ומספרים עשרוניים",
          "group": "dec",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c82a4f617f9340adbd493f55c2f30ec0",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "cf88e6fe5db74a37a167d388e32b5bda",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c4aeefcd86e541f38d3d3d6d88e38b27",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 30,
          "title": "חיבור וחיסור מספרים עשרוניים ואומדן",
          "group": "dec",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c959c7a8f4064a0db9dc7b9b3af42a09",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0dec15979b9f424e9e1a12484f33cd74",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a3b676973d404e52abf3a94a02527040",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 31,
          "title": "שטח משולש בסיס וגובה",
          "group": "area",
          "icon": "gridrect",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "0df19a15439844c19046824b58d839ff",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "a5d5558f754d4af9ac9a8bd5bde8966d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "8be63237709b4eb1a5574b8f65097850",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 32,
          "title": "נעלמים ומשוואות בשברים",
          "group": "frac",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "fa8592180c5a42f9bf77b69bf9e4993d",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "62c5fcb4518e4b16bb70194bb635a320",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "435846964cae4c21bf8fa6685bc9f89a",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 33,
          "title": "ממוצע וחקר נתונים",
          "group": "data",
          "icon": "bars",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "25a35bec1b9b4104892ce769859a6512",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "207e690c250944928d94ddb2384ec7d8",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "ff4c197865614c76b543d1546f4b4c7a",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 34,
          "title": "שכיחות סיכוי וזמן מתוך נתונים",
          "group": "data",
          "icon": "clock",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "a026f35df72e4a2488e5dbdac76cfcb9",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "f46b9f920bde495497cc05b2c76d6e7e",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "f2ab05fea8574817afa0fa8c205c7341",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 35,
          "title": "שיקוף סיבוב והזזה",
          "group": "geo",
          "icon": "mirror",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5c162439c4464cc5beeaafd6645464dd",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "1de7ecd9b3ec44a4a183002b4475ad4c",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a1a015a125c442d68ba44a6890cbc5fd",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        }
      ]
    },
    {
      "grade": 6,
      "label": "כיתה ו׳",
      "emoji": "🚀",
      "groups": [
        {
          "key": "fracmul",
          "label": "כפל וחילוק שברים",
          "reducedProgram": false
        },
        {
          "key": "dec",
          "label": "מספרים עשרוניים",
          "reducedProgram": false
        },
        {
          "key": "solid",
          "label": "גופים, נפח ושטח פנים",
          "reducedProgram": false
        },
        {
          "key": "pct",
          "label": "אחוזים, יחס וקנה מידה",
          "reducedProgram": false
        },
        {
          "key": "geo",
          "label": "גיאומטריה",
          "reducedProgram": false
        },
        {
          "key": "num",
          "label": "מספרים ופעולות",
          "reducedProgram": false
        },
        {
          "key": "data",
          "label": "נתונים",
          "reducedProgram": false
        },
        {
          "key": "synth",
          "label": "סיכום וחשיבה",
          "reducedProgram": false
        }
      ],
      "topics": [
        {
          "id": 1,
          "title": "כפל שבר במספר שלם",
          "group": "fracmul",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "83109f8e238549a3bdc19f79108144cb",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4b290d5f7ff84bba92a8922754904fc8",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a338383a6d6840deb2034c5c1aee7d2d",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 2,
          "title": "כפל כחלק מכמות ושטח",
          "group": "fracmul",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "fb7b23a6ba0148a1b3214b2bded38404",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0a4f563e6e524a4197827361d4beba41",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "3006527c1a284acd82fa8d3666ec2b38",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 3,
          "title": "כפל שבר בשבר",
          "group": "fracmul",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "0b5f334408b54a6296ae689cd3825c14",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "f9601108b5c041018a64abfcfadd3c70",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "7293e2a2261f426fbdda52a3fee8f0da",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 4,
          "title": "כפל מספרים מעורבים",
          "group": "fracmul",
          "icon": "times",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "e38b2869141b41fb9f000c5cd3dcad50",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "38e317b81414403db63211a098802715",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "5e27f374f1174eb5bb599e0f376b44d7",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 5,
          "title": "כפל שברים יישום ובקרה",
          "group": "fracmul",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5887c0d0837b464a9fa34a05ddea50d0",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d6daf1c7a6704c19aae5d63c82bff8db",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "8ef7dfbb350a4928a398258415f2f192",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 6,
          "title": "משמעות חילוק שברים",
          "group": "fracmul",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c57518a2c69e482685be059fec68470a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "3701d63874d341b8aac8d529b4cebcd6",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "88fd2c8e7b7344108109d63c556ca435",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 7,
          "title": "אלגוריתם חילוק שברים והופכי",
          "group": "fracmul",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "c73305ad3c064839bf4375ee1cb23f29",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0be14af5dc214d23975e51eb5050bd36",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "43c898389ca74873a6972e49f6ae024e",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 8,
          "title": "כפל וחילוק שברים בחירת פעולה",
          "group": "fracmul",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "f163f83d87f849f4b981db6ee2722269",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "96d53ded6e0044dfb07e32ef87d7941f",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "46df9eaca3ff48b581474f29bab19c80",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 9,
          "title": "כפל מספרים עשרוניים",
          "group": "dec",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "1ea1f15a94f34e66b8c2be73548ffc5a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "f7e52398769742119ef519ca780a2910",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "2feaa550e5624413850647e884ea7076",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 10,
          "title": "חילוק מספרים עשרוניים",
          "group": "dec",
          "icon": "frac",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "512187a59bb74fc1aea64cc35aa5a23f",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "37bc30ee47e147b082dbd33af980a151",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "7ad8b30e2e8f4e64b089a3233e7e6beb",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 11,
          "title": "חקר גופים ותכונותיהם",
          "group": "solid",
          "icon": "prism",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "a373338a56b04c8a8252aaf5cb15e36a",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0977e97f7d95447585aab8b01270ca3d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a9e9bcfb23534a17aee0c47ff808a22d",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 12,
          "title": "תיבות ופריסות מעבר בין דו־ממד לתלת־ממד",
          "group": "solid",
          "icon": "cube",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "26eedcd10ea64b7e9994367bfcd90c33",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "4cbce46755aa48bdb2637ab19efabe5a",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "2a659fe72592474693a00b469687867b",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 13,
          "title": "שטח פנים של תיבה",
          "group": "solid",
          "icon": "cube",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "b974946af46b47f3b95da3d76c9bb7d8",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "b1e3a1e58df2423fbbe265dc84eba96d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "6a828a45dba340c190817ed516eea6b2",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 14,
          "title": "נפח תיבה ומבנים",
          "group": "solid",
          "icon": "cube",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "73c7da8297034ae885f2f12d9de66e68",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "9afd181d018240c7a4421edf5cacf1d7",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "e224d2095c3640e6b17f36cc113d3663",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 15,
          "title": "קיבול סמ״ק ליטר ומ״ק",
          "group": "solid",
          "icon": "cyl",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "88fdc091ceb04702a8c386094cb97627",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "bfd3f3ca19da48c4afb5038ff159fa7d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "73a2e04f778643e2ade45ba38ffb242b",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 16,
          "title": "מרובעים ויחסי הכלה חזרה מנומקת",
          "group": "geo",
          "icon": "ratio",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "bbf3d375a36f4fd1a609bb875822f059",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "d8b002095de6412ab85048f3910e60df",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "d00ead119d7a4edf975eee7b7698bb1a",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 17,
          "title": "דף סיכום מדידות גאומטריה ופתרון רב־שלבי",
          "group": "synth",
          "icon": "ruler",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "37bd6cb1cf224c10bb5c352731e2bd5d",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "73dbb957351b4c4c818afc8694eedca8",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "85be0c2282a34d91b2fbdf474237077d",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 18,
          "title": "שבר עשרוני ואחוז שלושה ייצוגים לאותו מספר",
          "group": "pct",
          "icon": "percent",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "e85bc87a7bdb49d780d445b6d4a0eca3",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0e4e3d1c0b744f4b982d5cab44aa1729",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "77aadbfee73a4d2fa104c5f2bd2b637b",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 19,
          "title": "אחוז כחלק מכמות",
          "group": "pct",
          "icon": "percent",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "3b2a86c6eda04c9f8306847cf8b3a1b5",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "e6085f0b07e9474a84bf173f1b6a2a79",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "2b940056be9b44b78c566b16ec2b452d",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 20,
          "title": "מציאת השלם ויישומי אחוזים",
          "group": "pct",
          "icon": "percent",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "b72fa1e34ff84f15802173f2dcf8dd0f",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "1229226e126b4a4b908488503eafcba4",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "1f47546e37aa40cf8814c485ee6a3e30",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 21,
          "title": "יחס משמעות ייצוג ויחסים שקולים",
          "group": "pct",
          "icon": "ratio",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "21d2e85e62174c03aaa3dde332f01552",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "ed6ea5745d3848768ab3eb8431330a93",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "e76fe2ed7c15497da019eb0989b0a0b1",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 22,
          "title": "קנה מידה במפות ובשרטוטים",
          "group": "pct",
          "icon": "map",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "044d3f37c6bd4fada6aa6192ba3d0fe3",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0ec9f2398585408dada6611f6fa5557d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "4d53088bd9ca4dee89007cc14a7a33c1",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 23,
          "title": "מספרים ופעולות סדר אומדן ובדיקת סבירות",
          "group": "num",
          "icon": "magnify",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5845c92848604001a850327cc12b9233",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "144b323401d547b5b0d7251e415d701b",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "84592328cbd3460f9fa860ec5aa536f3",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 24,
          "title": "אוספים ומייצגים נתונים",
          "group": "data",
          "icon": "bars",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "7411d987d16044fd865e7a4388042850",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "0cae47513a4c4701add68eb94159551d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "87c7df37ef5d4319badccbc7fb49ba35",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 25,
          "title": "משווים קבוצות ומנסחים מסקנות זהירות",
          "group": "data",
          "icon": "star",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "5c38d44d6eed4484bcb4dc43ea80f14d",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "91645de7a8294cbfb6c0643ce8a87949",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "cbb330d419134c1992b8e796aa47d836",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 26,
          "title": "שינוי ממדים מה קורה להיקף לשטח ולנפח",
          "group": "geo",
          "icon": "cube",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "b504d2a6490f4973b1608844220cb792",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "fb1ecc23a81946cf81e83dddf224da03",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a4100c050b4f46e5bf3983256762dccf",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 27,
          "title": "חוקיות ופתרון בעיות רב־שלביות",
          "group": "synth",
          "icon": "steps",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "79cc6db7432d4fd6a683ef45980d4299",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "608ccf74446b420e8d28a36ba023e34d",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "325dbe7b49a341aebe80b552c9cd80ec",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        }
      ]
    },
    {
      "grade": 7,
      "label": "כיתה ז׳",
      "emoji": "🧭",
      "groups": [
        {
          "key": "m09",
          "label": "ספטמבר",
          "reducedProgram": false
        },
        {
          "key": "m10",
          "label": "אוקטובר",
          "reducedProgram": false
        },
        {
          "key": "m11",
          "label": "נובמבר",
          "reducedProgram": false
        },
        {
          "key": "m12",
          "label": "דצמבר",
          "reducedProgram": false
        },
        {
          "key": "m01",
          "label": "ינואר",
          "reducedProgram": false
        },
        {
          "key": "m02",
          "label": "פברואר",
          "reducedProgram": false
        },
        {
          "key": "m03",
          "label": "מרץ",
          "reducedProgram": false
        },
        {
          "key": "m04",
          "label": "אפריל",
          "reducedProgram": false
        },
        {
          "key": "m05",
          "label": "מאי",
          "reducedProgram": false
        },
        {
          "key": "m06",
          "label": "יוני",
          "reducedProgram": false
        }
      ],
      "topics": [
        {
          "id": 8,
          "title": "מערכת צירים — היכרות וקנה מידה",
          "description": "צירים וראשית, שיעורי נקודה, בחירת קנה מידה מתאים וקריאת נקודות.",
          "group": "m09",
          "icon": "axes",
          "noamTopicId": "G7-T08",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T08",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-q1c-01-r1",
              "label": "רביע ראשון — נקודות, קטעים ומלבנים במערכת צירים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "2f071c99ad174ee3920a91913fd434cf",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t8-a-e-ms-20261117-q1c-01-r1",
                  "nativeExportSha256": "e9e80f5f0cf4f36757e69bdd94eda738dd3cc56c98b9b22ebddcf57065558f58",
                  "pdfSha256": "92d438e7520657c348b8e60f0f8c07c7beac3d81c25231697492e5575b39d02f",
                  "revision": 1,
                  "sourceSha256": "9c8e52473429a45db204f4174b602917d72fa9f8afcb071f73b4d559f8b559b2",
                  "worksheetId": "ms-g7-q1c-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "5f23963c723d41eb80388c93c27e6dc8",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t8-b-e-ms-20261117-q1c-01-r1",
                  "nativeExportSha256": "b9117c1384c4051d9e4f84e1066f98a2e47f04fe8d70664362f998bc1b2aa2d6",
                  "pdfSha256": "340ed4e2fc1481ec5bc9db7936132635b436ccabb4442d903d81513a23a41bbe",
                  "revision": 1,
                  "sourceSha256": "697515ec6e02d8d578769b6eb67816abd9e1e93b00f7d75a30b62c7ec9d8a7ad",
                  "worksheetId": "ms-g7-q1c-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "b8021eec9ef4442d91cbee655eafe1d0",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t8-c-e-ms-20261117-q1c-01-r1",
                  "nativeExportSha256": "dd58c6e732a4068c1759175c5108a49176e4a1678ba8421321abf475e138bd8c",
                  "pdfSha256": "29d14a95e9ea336671506fd5e1b72c3e003bc951a92947b7fd1911f776edaf09",
                  "revision": 1,
                  "sourceSha256": "be3ae34667fa92ef8785208992444835163f86801ffce1e63f5d10c217768ea9",
                  "worksheetId": "ms-g7-q1c-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T72",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "2f071c99ad174ee3920a91913fd434cf",
                  "pb": "5f23963c723d41eb80388c93c27e6dc8",
                  "pc": "b8021eec9ef4442d91cbee655eafe1d0"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 1,
          "title": "מספרים מכוונים — ישר המספרים וערך מוחלט",
          "description": "מספרים חיוביים ושליליים על ציר המספרים, מספר נגדי, ערך מוחלט, השוואה וסידור.",
          "group": "m09",
          "icon": "numline",
          "noamTopicId": "G7-T01",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T01",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-dir-01-r1",
              "label": "מספרים מכוונים: סדר, מספרים נגדיים וערך מוחלט · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "9bbe74b00dd84b70957934d25886c099",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t1-a-e-ms-20261118-dir-01-r1",
                  "nativeExportSha256": "ac9739a6a2fb57fcb2522d1ccf4372a6945e7ce5114aa69a26e833234ea14bf6",
                  "pdfSha256": "680b84e0f33d05b17e92df02c048733cf3a6feee07fadb05f7ef26652a4f09f9",
                  "revision": 1,
                  "sourceSha256": "594da3aa0f9fefca5d764ae649af67d93b1011b4924691d453221bb1d248129a",
                  "worksheetId": "ms-g7-dir-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "aef807ca2bdf40b89a2b79ab40d37a60",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t1-b-e-ms-20261118-dir-01-r1",
                  "nativeExportSha256": "1b382f2ce67f3131dadd08998281cc4c6c10147fde3f4631fe7afcb6d43f7022",
                  "pdfSha256": "dba54ff14f7468fa2aad5b31b39d09411a67bde484163a8e976566ad9e662bdf",
                  "revision": 1,
                  "sourceSha256": "bfe91e2516e89d9ce4ded4a2ce36c3c1da339a80150d06f90ca3a3f0e31090ed",
                  "worksheetId": "ms-g7-dir-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "79552e1ba9aa4920af9e00a2b9c5c1f8",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t1-c-e-ms-20261118-dir-01-r1",
                  "nativeExportSha256": "8554210533db246b8d30fcc5b7aa23d80710445d305c5dfaefb591605b8b325a",
                  "pdfSha256": "990f0628e92f3fc787149cf2387652a1329e2af48ddd8038e1f73d968605374b",
                  "revision": 1,
                  "sourceSha256": "8ff46d5cd0f0d18b25b87196e2c1dba7f40ea02fed6edff2842dacc7155110b5",
                  "worksheetId": "ms-g7-dir-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T63",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "9bbe74b00dd84b70957934d25886c099",
                  "pb": "aef807ca2bdf40b89a2b79ab40d37a60",
                  "pc": "79552e1ba9aa4920af9e00a2b9c5c1f8"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 11,
          "title": "זוויות חלק 1 — היכרות, סימון ומדידה",
          "description": "סוגי זוויות, סימון וקריאה נכונה, מדידה ובנייה בעזרת מד־זווית.",
          "group": "m09",
          "icon": "angle",
          "noamTopicId": "G7-T11",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T11",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-ang-01-r1",
              "label": "מהי זווית, סימון זוויות, סוגי זוויות ומדידת זוויות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "f5ebdde1cefc4b9483d48894ed9f419d",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t11-a-e-ms-20261118-ang-01-r1",
                  "nativeExportSha256": "41fa906d9de43122d16526070ce6d7b9aa5d2533d08acadd3fcf3c5b3d2397a9",
                  "pdfSha256": "88d03cda26c913407793645db26c2201372827d2d9f4175e9c8585aac5cf7eee",
                  "revision": 1,
                  "sourceSha256": "373c7b0794353177ff14c1570e97f69480922091c170211081570308f24ca445",
                  "worksheetId": "ms-g7-ang-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "be4d3aa8e1244697895cbf263b549827",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t11-b-e-ms-20261118-ang-01-r1",
                  "nativeExportSha256": "76ab21e28a0c878f9a6d407bae8136d972fe2c13a50cd8951d0b452ad4d96533",
                  "pdfSha256": "814096b23249275593e7b52273dfdd602d844c332510dfadfaa6839af1a68474",
                  "revision": 1,
                  "sourceSha256": "ea6c1f42458890b2a01c801324eb8aade5b5a4129958bbc1c131aebf00b2d0b7",
                  "worksheetId": "ms-g7-ang-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c91d007982374cd19f47a714486c85bf",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t11-c-e-ms-20261118-ang-01-r1",
                  "nativeExportSha256": "0d4e92f715654fb2ad5acfd19312353634233836df7a43cd7f39713ce249164c",
                  "pdfSha256": "2303ae152fa7b13b7c0d8b88830aa81ef24889ceac894bb28f2ccb5d26cb1a73",
                  "revision": 1,
                  "sourceSha256": "01c4906f5d2a4aee434b0eec840a6657bda889a40f0737b2e73357338f0a848b",
                  "worksheetId": "ms-g7-ang-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T53",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "f5ebdde1cefc4b9483d48894ed9f419d",
                  "pb": "be4d3aa8e1244697895cbf263b549827",
                  "pc": "c91d007982374cd19f47a714486c85bf"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 2,
          "title": "חיבור וחיסור מספרים מכוונים",
          "description": "חיבור וחיסור מספרים חיוביים ושליליים, סימנים סמוכים, תנועה על הציר ובעיות מהחיים.",
          "group": "m10",
          "icon": "plusminus",
          "noamTopicId": "G7-T02",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T02",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-sgn-01-r1",
              "label": "חיבור וחיסור מספרים מכוונים — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "17d11119121447229e07c86da98ef6c5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t2-a-e-ms-20261115-sgn-01-r1",
                  "nativeExportSha256": "9a5248c2ab509ff2c63d7c894aa679d38f8f6b0051a4a83701afbea6c1310227",
                  "pdfSha256": "0a1d0fdf59a1a9019a28ac3fda31e902e98e4dd19d1d0f4bbe41af632eacf95a",
                  "ramzi": {
                    "canonicalSourceSha256": "08a9a1e41a132f8d4e891b123d85f26a3e86a8492af2b7f44d623f312ac37b06",
                    "hintCount": 108,
                    "itemCount": 36,
                    "learningScopeSha256": "d28db6897438eac99d147ff321a5f87741efb12d7a41252b267cbe9bd02bf394",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-sgn-01-r1.json",
                    "manifestSha256": "ead767e38b6e985656acfc5d2481e3ee53e33d0f6a2f4ce04580ad3e2ce06c00",
                    "nativeExportSha256": "9a5248c2ab509ff2c63d7c894aa679d38f8f6b0051a4a83701afbea6c1310227",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "9a5248c2ab509ff2c63d7c894aa679d38f8f6b0051a4a83701afbea6c1310227",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "142a662d5f6a6d3733e1c00fdbc0b4d37973b8e2a50a080a6ba8756d96182bbc"
                  },
                  "revision": 1,
                  "sourceSha256": "08a9a1e41a132f8d4e891b123d85f26a3e86a8492af2b7f44d623f312ac37b06",
                  "worksheetId": "ms-g7-sgn-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "02768a8216e04f3cb2ef06e168d2fb3d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t2-b-e-ms-20261115-sgn-01-r1",
                  "nativeExportSha256": "baef5e6533988d702904dcdfcf2e63c2e0185be71eb0b3242c6967acc6134c83",
                  "pdfSha256": "86a23efc4cbfaa8661091e21b40ba91cbb7652ef2d0008db1c80a593bb2b85eb",
                  "ramzi": {
                    "canonicalSourceSha256": "2c4eb4955cc9390799e168cdde43d8ff8a9b05047bdec7874ddb40ce0a4af27e",
                    "hintCount": 108,
                    "itemCount": 36,
                    "learningScopeSha256": "d28db6897438eac99d147ff321a5f87741efb12d7a41252b267cbe9bd02bf394",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-sgn-01-r1.json",
                    "manifestSha256": "96cc5950e1258b62729d37116b5dd60ed89b5e812ef281a9559ea772fbfafbe0",
                    "nativeExportSha256": "baef5e6533988d702904dcdfcf2e63c2e0185be71eb0b3242c6967acc6134c83",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "baef5e6533988d702904dcdfcf2e63c2e0185be71eb0b3242c6967acc6134c83",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "142a662d5f6a6d3733e1c00fdbc0b4d37973b8e2a50a080a6ba8756d96182bbc"
                  },
                  "revision": 1,
                  "sourceSha256": "2c4eb4955cc9390799e168cdde43d8ff8a9b05047bdec7874ddb40ce0a4af27e",
                  "worksheetId": "ms-g7-sgn-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "9bcde832879d4dd785b2ad8b94d62ac9",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t2-c-e-ms-20261115-sgn-01-r1",
                  "nativeExportSha256": "58c208bddb74f7ed77da5a2399ba4946f299416dca266268a65b702635293761",
                  "pdfSha256": "93232ad104639fb54f55138ccc35f2b04fc37693e13efb9be4878d64d900f717",
                  "ramzi": {
                    "canonicalSourceSha256": "a2f4c3bcc1cb1ba4e9f406f47e6e3d76a82550f573b35ceff9c8876c0860bf04",
                    "hintCount": 108,
                    "itemCount": 36,
                    "learningScopeSha256": "d28db6897438eac99d147ff321a5f87741efb12d7a41252b267cbe9bd02bf394",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-sgn-01-r1.json",
                    "manifestSha256": "1f4cb107aadd1384162eaed8276a09edca6a4dff6c1390a82200e56e9fce6b1a",
                    "nativeExportSha256": "58c208bddb74f7ed77da5a2399ba4946f299416dca266268a65b702635293761",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "58c208bddb74f7ed77da5a2399ba4946f299416dca266268a65b702635293761",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "142a662d5f6a6d3733e1c00fdbc0b4d37973b8e2a50a080a6ba8756d96182bbc"
                  },
                  "revision": 1,
                  "sourceSha256": "a2f4c3bcc1cb1ba4e9f406f47e6e3d76a82550f573b35ceff9c8876c0860bf04",
                  "worksheetId": "ms-g7-sgn-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T91",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "17d11119121447229e07c86da98ef6c5",
                  "pb": "02768a8216e04f3cb2ef06e168d2fb3d",
                  "pc": "9bcde832879d4dd785b2ad8b94d62ac9"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-sgm-01-r1",
              "label": "מספרים מכוונים: תנועות על ציר המספרים, רווח והפסד וכללי הפעולות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "87fdda260dd04ae5accbb003ad348dec",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t2-a-e-ms-20261118-sgm-01-r1",
                  "nativeExportSha256": "a1aa057e5f919cf6587ac588ef901566ce2c3b4fcf6897b09ad08e38bf6f5cbf",
                  "pdfSha256": "9486827ae4373bfb77cf7dd696c1c618b42a00611c4192909cf3c463d5986f10",
                  "revision": 1,
                  "sourceSha256": "4cf37f0b7a877ccf569ccced7367bc351f6c86cae1d6f55fb72656781a1489a6",
                  "worksheetId": "ms-g7-sgm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "df8ee1c286ab495b955332ca7cbe9a09",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t2-b-e-ms-20261118-sgm-01-r1",
                  "nativeExportSha256": "07c167c4395f31d333b2fe78dbcd24f94cb2ca848599223d74808ae2d3c76ef7",
                  "pdfSha256": "9087643a13e62a72822f4b4711261689edba7c01cba7640949ff53990d91d57a",
                  "revision": 1,
                  "sourceSha256": "d5ffb37390944599e7d0ba8746527c438e97f383a3109cdde35718d47620a516",
                  "worksheetId": "ms-g7-sgm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "38f236b06be548df9f0c47086874b5e8",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t2-c-e-ms-20261118-sgm-01-r1",
                  "nativeExportSha256": "5ccacd73b0fd75bebb1d60bb4052d164f3f2dbec1f8fcf827435de4dba407ba7",
                  "pdfSha256": "d7a44e3c78a383f0eadca045b60c0e0a505b39fa414ffb77e7ba9e48dec58984",
                  "revision": 1,
                  "sourceSha256": "b0f86758d14ac0e654e765fd35974069c14938d9d4ec31c6c2b4058572d7754d",
                  "worksheetId": "ms-g7-sgm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T104",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "87fdda260dd04ae5accbb003ad348dec",
                  "pb": "df8ee1c286ab495b955332ca7cbe9a09",
                  "pc": "38f236b06be548df9f0c47086874b5e8"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 9,
          "title": "הרחבת מערכת הצירים חלק 1",
          "description": "ארבעת הרביעים, שיעורים שליליים, נקודות על הצירים ושיקוף נקודות.",
          "group": "m10",
          "icon": "quadrants",
          "noamTopicId": "G7-T09",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T09",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-crd-01-r1",
              "label": "מערכת צירים בארבעה רביעים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b5d0cd4f1bba4f40b2460025c87649df",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t9-a-e-ms-20261117-crd-01-r1",
                  "nativeExportSha256": "1b8ae2cdf450764a7bdeefb6ecfb105e31fa119184d28a68ffe2ebfb2a26bc23",
                  "pdfSha256": "cb5306dcd465f6d24bf4195d550c3fc375fafb1bf2b391a76ea633280fe2b0be",
                  "revision": 1,
                  "sourceSha256": "6811f8741f912159f1e908580d35716aaf21d1463003ac0dafbe890f7ce08fe5",
                  "worksheetId": "ms-g7-crd-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "5515f70f1f724488923aae8e2c0940f0",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t9-b-e-ms-20261117-crd-01-r1",
                  "nativeExportSha256": "a5c46946d651ec193702e2999e7556c1fa1f0cc6169f78367522dcc8139627c0",
                  "pdfSha256": "1be1b3c43d3469ec32e858d4cfc0a073bf26cd0d039ff9f3de42dccde1475108",
                  "revision": 1,
                  "sourceSha256": "c327d8d980643d96f2fa2917da46c29688c7ae4103710e2e1906bb3d51e29067",
                  "worksheetId": "ms-g7-crd-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "16f6f1731e154dfa87c0b330004190ac",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t9-c-e-ms-20261117-crd-01-r1",
                  "nativeExportSha256": "547088263fdac6d46061b9cd4a279d22995b6c4cef1b5fe2a4de610b2d8442dd",
                  "pdfSha256": "5e4eb21d45d328fe9a4a011171507495a814f5f2ac6fe5b34a6e8617e8b5e423",
                  "revision": 1,
                  "sourceSha256": "d374341f3a4220c8197135f8afec8c8391a08a1f1e52358bce27ad2ecb50e6fa",
                  "worksheetId": "ms-g7-crd-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T80",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b5d0cd4f1bba4f40b2460025c87649df",
                  "pb": "5515f70f1f724488923aae8e2c0940f0",
                  "pc": "16f6f1731e154dfa87c0b330004190ac"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 12,
          "title": "זוויות חלק 2 — יחסים ופעולות",
          "description": "זוויות צמודות וקודקודיות, משלימות ונשלמות, חוצה זווית וחישובים.",
          "group": "m10",
          "icon": "protractor",
          "noamTopicId": "G7-T12",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T12",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-ang-03-r1",
              "label": "זוויות צמודות וזוויות קודקודיות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c3967f7b32b146b8baf018c231f875ba",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t12-a-e-ms-20261118-ang-03-r1",
                  "nativeExportSha256": "d1a1bf004a14d650d7153b085c2ad25425a9c8313644d5b62d72fa19876ebc64",
                  "pdfSha256": "273347ca2c0e1828cb39ab0b37fc99bf893dbd9f016656f95a9d4d366ac5180b",
                  "revision": 1,
                  "sourceSha256": "b2caf3b300ad97e7e7f695ad19b08e7b0ba836f21b357d69f2d61322a98438db",
                  "worksheetId": "ms-g7-ang-03-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "e12f3c2810064d26a1bb3c6eb141e90c",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t12-b-e-ms-20261118-ang-03-r1",
                  "nativeExportSha256": "cef9f04f50425bcccf33f10721f4630722c20769ab38d3da573541f22b0cea09",
                  "pdfSha256": "c31b83a5bc4fbabe64185c28e102cf60d1a77c464d69a18a8c6b3ec63dbcffe2",
                  "revision": 1,
                  "sourceSha256": "1c7bff1141a8e9e3059b8a417b2f39145d999e2f46d923c2e70cdf3e2a708d0f",
                  "worksheetId": "ms-g7-ang-03-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "38e0d3aaac1c465da4da7f882bb6b6c4",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t12-c-e-ms-20261118-ang-03-r1",
                  "nativeExportSha256": "b9148bf51b8fa41c9d251674ea5646eebf1c901c34407ff9abe9d4a636d3436a",
                  "pdfSha256": "7fd6335345d5f095dd637c8f64d9b35088d7ae20669547ef234fd99b09373dba",
                  "revision": 1,
                  "sourceSha256": "8bdd595a88e6d5907ebc25c1a41fc55b8f7816cff5717b23877fba4dbadaa4e1",
                  "worksheetId": "ms-g7-ang-03-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T55",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c3967f7b32b146b8baf018c231f875ba",
                  "pb": "e12f3c2810064d26a1bb3c6eb141e90c",
                  "pc": "38e0d3aaac1c465da4da7f882bb6b6c4"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-ang-02-r1",
              "label": "חוצה זווית, סכום והפרש זוויות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "52b3151002574981b53e62c91fbaa9c6",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t12-a-e-ms-20261118-ang-02-r1",
                  "nativeExportSha256": "02ad02e4dc60186fa41af3fa72c793a096ef5f4066b72cdbeb3f8981dec18b8e",
                  "pdfSha256": "f1bac58554d52b83a35eac2641c8918d7feb7a9d462ce6bbeb372e5f76f4af09",
                  "revision": 1,
                  "sourceSha256": "915cef115f8421dbc74ce88b0d8d126cf77c822a57df511e2dac6e7deebaa2c8",
                  "worksheetId": "ms-g7-ang-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "c296c598371b4eb7aac1e1ffc91dac92",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t12-b-e-ms-20261118-ang-02-r1",
                  "nativeExportSha256": "a508393697aab60ba0ab8651bcb331430f62ec92de9b44d4f25fb0fdd81bdd96",
                  "pdfSha256": "c4b22a646e10c922510aab44069a6b4fd47360a1b18b54020c8c301848c0eeab",
                  "revision": 1,
                  "sourceSha256": "6408fac5bd08815fa2f9e298ba3cfde99f8066c2e06f6fa2a88489437c5a9cb1",
                  "worksheetId": "ms-g7-ang-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "0246f51e8fc3497284208e691322fe98",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t12-c-e-ms-20261118-ang-02-r1",
                  "nativeExportSha256": "e78c679b72b8fe2e1d4111f3c707b15d419d41e74db59b16066d7ecf2d051d46",
                  "pdfSha256": "48c5f4e56da8c24c1e895440456cdc5b7cd8ada81509b45e2a594ec399927fc8",
                  "revision": 2,
                  "sourceSha256": "c927cc5256331e4277256c55e56b866e027f8aa611399505041ff659a791d2c0",
                  "worksheetId": "ms-g7-ang-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T54",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "52b3151002574981b53e62c91fbaa9c6",
                  "pb": "c296c598371b4eb7aac1e1ffc91dac92",
                  "pc": "0246f51e8fc3497284208e691322fe98"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 13,
          "title": "זוויות — דף חזרה מסכם",
          "description": "חזרה על כל יחסי הזוויות, חישובים מורכבים וכתיבת נימוקים.",
          "group": "m10",
          "icon": "clipboard",
          "noamTopicId": "G7-T13",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T13",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-anr-01-r1",
              "label": "זוויות — דף חזרה מסכם · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "34a33876fba3417e95fc861b045ad550",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t13-a-e-ms-20261122-g7-anr-01-r1",
                  "nativeExportSha256": "aebb66d96b23d21bb2e3c0bfc7e6f672db4bfbb81df5674de5a541c07a773dbe",
                  "pdfSha256": "f219f9a67cc5245e8f22e1dee75a851fc06e70fb2b224643139f646b1de19bbd",
                  "revision": 1,
                  "sourceSha256": "990b1c8d0b330f8f502c6c92250844cac96e2e4474ce6ac5e2b25021f2ab9d82",
                  "worksheetId": "ms-g7-anr-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "815040ca8756401ba0818e45ff47d7d6",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t13-b-e-ms-20261122-g7-anr-01-r1",
                  "nativeExportSha256": "6198553bd95f189796ce815b943d73209932e34e213122307a8f62080f0832f3",
                  "pdfSha256": "dcc7623025a352def51c7c86427b09dda6854eff4a6ba975a2ebd3b039c2e0f3",
                  "revision": 1,
                  "sourceSha256": "665496aa2ce4a0138a42ae1fd4beb697da390aa8007c9c3594c98ede7089a742",
                  "worksheetId": "ms-g7-anr-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "71502f15e2e74e4e8cd2da43de7f77f7",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t13-c-e-ms-20261122-g7-anr-01-r1",
                  "nativeExportSha256": "679c66b3fcc7a05cbcf448e27f4807fe687a0ce9d127c1f33bf6a78a7de0e8fc",
                  "pdfSha256": "a36b63c8799e6c2fcaba3444413538c3c05b3f5e42523bfed4bc4c8d4cec5368",
                  "revision": 1,
                  "sourceSha256": "d70343344622f4960f1233a282c875d1aa648fe724e2447db5a0dc2e5e78df31",
                  "worksheetId": "ms-g7-anr-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T133",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "34a33876fba3417e95fc861b045ad550",
                  "pb": "815040ca8756401ba0818e45ff47d7d6",
                  "pc": "71502f15e2e74e4e8cd2da43de7f77f7"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 10,
          "title": "הרחבת מערכת הצירים חלק 2 — יישום והעמקה",
          "description": "מרחקים בין נקודות, צורות במערכת הצירים וחישובי היקף ושטח.",
          "group": "m11",
          "icon": "analytic",
          "noamTopicId": "G7-T10",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T10",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-cpa-01-r1",
              "label": "הרחבת מערכת הצירים חלק 2 — יישום והעמקה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "51de50e3976b4fb097317b045805bb17",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t10-a-e-ms-20261122-g7-cpa-01-r1",
                  "nativeExportSha256": "49ae3e27d09a1e3e16b0ef602b0eada45e4dfe3b1a06a0eccbb5ce10b4a5918a",
                  "pdfSha256": "77f38be7b4fe25196b727310f643ae9dacdd26b37686647210bc5fa48952df6e",
                  "revision": 1,
                  "sourceSha256": "c14a93682facd3d9430cf0365ac5356d2366f13173905c4c408252edf61f7183",
                  "worksheetId": "ms-g7-cpa-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "056b6d84f2134cac9370ef5cbf56e3fe",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t10-b-e-ms-20261122-g7-cpa-01-r1",
                  "nativeExportSha256": "a4f00a6b4e090e6def403afc6daf7e77e2e93e70cf25435d10d7296f1f50fe5c",
                  "pdfSha256": "47cb4c251f3304c37fae21fb366f1d6ba9e13bfddb4136960cce1013af1820b9",
                  "revision": 1,
                  "sourceSha256": "0fc918e25a8073038a081463ae82197f73b46fe6b66be154ad58b49624e55cb3",
                  "worksheetId": "ms-g7-cpa-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "6424d21a998b49bc998d6b4b8e444b9c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t10-c-e-ms-20261122-g7-cpa-01-r1",
                  "nativeExportSha256": "86058ceba0d270fec874b4ab3eed53f026607512af436889286044a641d7e611",
                  "pdfSha256": "72820d45d05737e0eff5e8cb8660087ffc907629d4eadbee847140cb625221ca",
                  "revision": 1,
                  "sourceSha256": "00a29e01310a0afc71084f7e485b2ac0dedeaf4e23c3994efbbb311869b83709",
                  "worksheetId": "ms-g7-cpa-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T132",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "51de50e3976b4fb097317b045805bb17",
                  "pb": "056b6d84f2134cac9370ef5cbf56e3fe",
                  "pc": "6424d21a998b49bc998d6b4b8e444b9c"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 3,
          "title": "כפל מספרים מכוונים",
          "description": "חוקי הסימנים בכפל, מכפלה של כמה גורמים ופישוט ביטויים.",
          "group": "m11",
          "icon": "times",
          "noamTopicId": "G7-T03",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T03",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-mul-01-r1",
              "label": "כפל וחילוק מספרים מכוונים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "e7efb95a61ad4640ab080f10bb136240",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t3-a-e-ms-20261117-mul-01-r1",
                  "nativeExportSha256": "fb16f7261825c7a74bf7ae63001b5bebb570917fb52ef353c7004e2c7974358c",
                  "pdfSha256": "9a4ec7385a76278796127088417f0c69091ca6d6782873ee16c39676aac9db74",
                  "revision": 1,
                  "sourceSha256": "56d766b6e72825e7684412db59a64e76c249f540ea82857ee242e87095fc7ec3",
                  "worksheetId": "ms-g7-mul-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b45c4d505e824ff68b829af6b5231301",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t3-b-e-ms-20261117-mul-01-r1",
                  "nativeExportSha256": "3daa5b408cf4c74ef08bf04d8557038b713ed9648c749560e485a049c7f21a64",
                  "pdfSha256": "6d8ad32a67bc9dd9a939017afaf7945ab4f78e70a299a3e988893fc8b90e8d79",
                  "revision": 1,
                  "sourceSha256": "02c4ede8a7952bc8d2a7e39b235235861c179f5d163b67f85f68b2f36e8f25c8",
                  "worksheetId": "ms-g7-mul-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "470f0fb5870f44adab9a13d94271011a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t3-c-e-ms-20261117-mul-01-r1",
                  "nativeExportSha256": "9c8b2168c0b2bb49c9718f73293db37e35e30ba7ab188d430e179016870e462b",
                  "pdfSha256": "bb19d1a57dab1ba5dd9bdba89e534bf9f43d66cf090b942dd014a3d5c322b732",
                  "revision": 1,
                  "sourceSha256": "1a863ec20266fb44f0be736c943ae69ef99636ca11d0cd95022c6f1eb605d165",
                  "worksheetId": "ms-g7-mul-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T93",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "e7efb95a61ad4640ab080f10bb136240",
                  "pb": "b45c4d505e824ff68b829af6b5231301",
                  "pc": "470f0fb5870f44adab9a13d94271011a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 4,
          "title": "חילוק מספרים מכוונים",
          "description": "חוקי הסימנים בחילוק, שברים עם סימן שלילי והקשר לכפל.",
          "group": "m11",
          "icon": "divide",
          "noamTopicId": "G7-T04",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T04",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-div-01-r1",
              "label": "חילוק מספרים מכוונים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "db5baa859de142128aad482bca46ac10",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t4-a-e-ms-20261122-g7-div-01-r1",
                  "nativeExportSha256": "9b8d4db8a1ec2013ae98a1f810ee3f2279dfdaea9c7793a46ed8df485f4ddd44",
                  "pdfSha256": "e1216f77ad567107d5b858159930c4d479f3775c1d149ce8273c11e6907a7b97",
                  "revision": 1,
                  "sourceSha256": "a20b5243a1811b8c8478f6f37f0618e69b61935a140ffe53ae1993ade61745ca",
                  "worksheetId": "ms-g7-div-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "620a65bb8ebf4349bebc893f348d90ef",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t4-b-e-ms-20261122-g7-div-01-r1",
                  "nativeExportSha256": "1903e72345da58451b38ee50a712ede7e77893aad49c2ba0c536076737313587",
                  "pdfSha256": "b4eef61fe09c1fca1b80dfb82321e3b191ca98db09fd3041324c9a721451b458",
                  "revision": 1,
                  "sourceSha256": "a8d5a9733ec36a82f6f8daf6bd4a054c52cc76afd79c3a4b3d07df766e4f7994",
                  "worksheetId": "ms-g7-div-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "138a1b4f51d5405c9965e0f8d0b7e6a2",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t4-c-e-ms-20261122-g7-div-01-r1",
                  "nativeExportSha256": "3185d8f8743bbfb03ed5a535dd29196dfc80d26c464dcd9619103971afa0e17a",
                  "pdfSha256": "c70df03f46466d2ae243551c767839efd82651ab01706a419865c08736b12e6d",
                  "revision": 1,
                  "sourceSha256": "951492706a648219984b994079618b1b70909080aafb29fec3929f07b6d6d318",
                  "worksheetId": "ms-g7-div-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T120",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "db5baa859de142128aad482bca46ac10",
                  "pb": "620a65bb8ebf4349bebc893f348d90ef",
                  "pc": "138a1b4f51d5405c9965e0f8d0b7e6a2"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 5,
          "title": "סדר פעולות החשבון במספרים מכוונים",
          "description": "סדר הפעולות, סוגריים, חזקות וקו שבר בביטויים עם מספרים מכוונים.",
          "group": "m11",
          "icon": "parens",
          "noamTopicId": "G7-T05",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T05",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-oop-01-r1",
              "label": "סדר פעולות החשבון במספרים מכוונים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "5742788c6a844f72856e757471d38bd5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t5-a-e-ms-20261122-g7-oop-01-r1",
                  "nativeExportSha256": "a9664a3345570410af5ae669250434bb2779faec63316f18d33d07e56fb79b20",
                  "pdfSha256": "17b6fe7685ac6d830b8c9d62390940b60b4c43edb3aa807771fcd32bb081e838",
                  "revision": 1,
                  "sourceSha256": "39a434086f269e02edf4c368645dbc086b2651f490442d0a393138a422d49772",
                  "worksheetId": "ms-g7-oop-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "0f05a673256448f4bc1dce608089748a",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t5-b-e-ms-20261122-g7-oop-01-r1",
                  "nativeExportSha256": "d797f3ff953bb647f0094b43540416a030fa7f6e5ee379bead535bc80b78d272",
                  "pdfSha256": "eb2d8fb4eb45c102b7f0e282bcf4de84d7fa40beb09ca31264eb19390f3d787c",
                  "revision": 1,
                  "sourceSha256": "2e1f560a0ba3b176a529c14be3e32fab37006d6aefc63db53c929b0b81294a1d",
                  "worksheetId": "ms-g7-oop-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "ca40e8fe96a44b01b47668a32b656d1c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t5-c-e-ms-20261122-g7-oop-01-r1",
                  "nativeExportSha256": "1236b284c177c429b99351111bec79b42bc7ef34194bc7e92821d2da38dc1487",
                  "pdfSha256": "1bb3c0830f1a39a28345c35a7dda79ede0eec5187b67ccb792600c9350d0803e",
                  "revision": 1,
                  "sourceSha256": "0ece5f793744271332a7140e95d5aeb108fd01bf50dabf1e26950b4d72b62c09",
                  "worksheetId": "ms-g7-oop-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T121",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "5742788c6a844f72856e757471d38bd5",
                  "pb": "0f05a673256448f4bc1dce608089748a",
                  "pc": "ca40e8fe96a44b01b47668a32b656d1c"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 15,
          "title": "משולשים מיוחדים",
          "description": "משולש שווה־שוקיים, שווה־צלעות וישר־זווית — תכונות, זיהוי וחישובים.",
          "group": "m11",
          "icon": "tritick",
          "noamTopicId": "G7-T15",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "650ad39b6ea141b4b5c19e377c6e8544",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "5d08961c3e254034ae218fb538d92efd",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "f2d78978ee4b4674868c14eca5f8e535",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": "G7-T15",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {
              "pa": "650ad39b6ea141b4b5c19e377c6e8544",
              "pb": "5d08961c3e254034ae218fb538d92efd",
              "pc": "f2d78978ee4b4674868c14eca5f8e535"
            }
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-spt-01-r1",
              "label": "משולשים מיוחדים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "a0a0ee9f9b3f48c3b74e7ac68520d56c",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t15-a-e-ms-20261122-g7-spt-01-r1",
                  "nativeExportSha256": "f6a49cea52501f063a4c2404822b8fc61734dfe7d453fc47ee6074068ee97d29",
                  "pdfSha256": "183c193c0b0771bafd05a94873b18d6f0b35ee375e62cdf45ca679250c1d7a4e",
                  "revision": 1,
                  "sourceSha256": "f9639be54bd5503784fa380a156925c4ed99f1341771c9c59a8439e4b3397f8f",
                  "worksheetId": "ms-g7-spt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "d067b7983b964fe9a439c6e51cd9f151",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t15-b-e-ms-20261122-g7-spt-01-r1",
                  "nativeExportSha256": "17caf097efd5d6b68f413c403ca0f250e34e4c70e0e1a6a1b188f8c6f24fc414",
                  "pdfSha256": "f6ed9543c4d4468a291f72326ad7d82696d57a75b4203149fe4af7980ff9b47b",
                  "revision": 1,
                  "sourceSha256": "cce4534f683eb0da93e293b1f6420ac961d4d77e68cd11280aae9c89a754dff1",
                  "worksheetId": "ms-g7-spt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "601c924a1c1344209109ac491f831509",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t15-c-e-ms-20261122-g7-spt-01-r1",
                  "nativeExportSha256": "ff3ee32c26ff9a6f7608a476872adbd7ea9d7eba59e148d7223d92d1060918ce",
                  "pdfSha256": "313518e0a44b57b0aa8f5c88016935bf7421828d287f2c1410522d5445bf1374",
                  "revision": 1,
                  "sourceSha256": "12caaa9d6bb49bf906788483c9c8143584b0d877ab895e11dbdd42589b51d251",
                  "worksheetId": "ms-g7-spt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T134",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "a0a0ee9f9b3f48c3b74e7ac68520d56c",
                  "pb": "d067b7983b964fe9a439c6e51cd9f151",
                  "pc": "601c924a1c1344209109ac491f831509"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 14,
          "title": "סכום הזוויות במשולש ובמרובע",
          "description": "משפט סכום הזוויות, זווית חיצונית וחישובי זוויות במשולש ובמרובע.",
          "group": "m11",
          "icon": "triangle",
          "noamTopicId": "G7-T14",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T14",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-ang-04-r1",
              "label": "זוויות במשולשים ובמרובעים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "5f86e81c30d4433b880b6722a816911d",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t14-a-e-ms-20261118-ang-04-r1",
                  "nativeExportSha256": "7390b2c57c98edcabb832d146fa25afc8e720afa010e375e5ee7ab604da17f65",
                  "pdfSha256": "fef3d289243e7b21115228661268b8cb8b700b8cb074bfd8e1cd0145a6bdd094",
                  "revision": 1,
                  "sourceSha256": "244b7b0af47fc7f9a1a92d3b6282c3e6addc88009d9702e2e870a9d08b4d0301",
                  "worksheetId": "ms-g7-ang-04-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a02da047e95e47b5bf14dcc8f2fbe18a",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t14-b-e-ms-20261118-ang-04-r1",
                  "nativeExportSha256": "8bbbf57308a0559f579fa81a371932458b30b1585b03062797cd42f7c4705e09",
                  "pdfSha256": "6af863c296cf24899318b5d3afa0ad7aabf3e788ec464d2262b32196480fff8b",
                  "revision": 1,
                  "sourceSha256": "da31f9120843b6c831fb7b496ad5507fa9d46d174eae8f227caf5e04c6392455",
                  "worksheetId": "ms-g7-ang-04-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "42860fc585fd431e86097ef79317e189",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t14-c-e-ms-20261118-ang-04-r1",
                  "nativeExportSha256": "2c43c916807e498e4cb6972753d09525368d385144da0ebc47eb452b668bc529",
                  "pdfSha256": "1c750641921dea4c36af53cf0460f5c6aa170e6de473d32ff0a422fb357a03c2",
                  "revision": 1,
                  "sourceSha256": "9bde1b33253588c3f5fba48b5beaa626517b0f4e570dc6ff2b2d662166d057c4",
                  "worksheetId": "ms-g7-ang-04-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T56",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "5f86e81c30d4433b880b6722a816911d",
                  "pb": "a02da047e95e47b5bf14dcc8f2fbe18a",
                  "pc": "42860fc585fd431e86097ef79317e189"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 17,
          "title": "מצולעים חופפים וטרנספורמציות",
          "description": "הזזה, שיקוף וסיבוב, זיהוי מצולעים חופפים והתאמת קודקודים.",
          "group": "m11",
          "icon": "twotri",
          "noamTopicId": "G7-T17",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T17",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261113-trn-r1",
              "label": "צורות חופפות, טרנספורמציות וסימטריה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "d78a4f9509dd4f61b6910f6ed05f8a49",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t17-a-e-ms-20261113-trn-r1",
                  "nativeExportSha256": "f9d0364e1069c086de35fbea075def1baac650686f3b67d4de1e8daa9038fd7b",
                  "pdfSha256": "c77a43f81c6fe47ba76dfa33d3abf2dec609f32ab870066a5afd1fcf3d9edc20",
                  "ramzi": {
                    "canonicalSourceSha256": "ef68dcbe5e7eb517780500aa74ef15ab5e98b10da999644eadf6d6af47a3ad30",
                    "hintCount": 159,
                    "itemCount": 53,
                    "manifestSha256": "904c7e12bcdffee45f6926cd7dd9900dd80e44495e2a7dd2b2a510d8933fa97d",
                    "nativeExportSha256": "6d0140f355dec8d52508a5fc6a29244b74966a65868d66a79368d6835b8d5770",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "f9d0364e1069c086de35fbea075def1baac650686f3b67d4de1e8daa9038fd7b",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "3e70499b80ba3e674bcabcb44eca2070dd9fbcc8d4e535fd59088c311c0eb1a4",
                  "worksheetId": "ms-g7-trn-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "ae405a96035b40188cafa046d2796cb5",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t17-b-e-ms-20261113-trn-r1",
                  "nativeExportSha256": "d2b157c9c72d42f989ecc71be111743f5eac32b93081a27b13cbf9d5a71ea4a0",
                  "pdfSha256": "aa949b0a983eeb27a4ceff136a7742d1cc7acfdb8607638d4d995d8e3eb1374c",
                  "ramzi": {
                    "canonicalSourceSha256": "27d39c85fbc3bf3ba73d385a271132f6f8f180afcd8d0dadba7ccdeb73483ad9",
                    "hintCount": 171,
                    "itemCount": 57,
                    "manifestSha256": "71277396c904d321cf9c010da330e4bb19b6ffdc177d0cf11c908042cc0eb8a1",
                    "nativeExportSha256": "a5ffb15c66e0c49f9a7319c267179b33c5b0e9cf4bcdd6645f14badadd25b76d",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "d2b157c9c72d42f989ecc71be111743f5eac32b93081a27b13cbf9d5a71ea4a0",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "b7405715ea03ca9a2fc14b5f41a695c34b0cd08cda92018709f4973b1a3df3be",
                  "worksheetId": "ms-g7-trn-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "6322003fe1264207a32e58f7ea094125",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t17-c-e-ms-20261113-trn-r1",
                  "nativeExportSha256": "ab46b97bdaf090fddd2be314c902f5a27199624a3453cceca573897a90d7b637",
                  "pdfSha256": "43adc3be6a9c4c89671189dac8c14979f8e716e48b219f87c19a49b94f4abfdc",
                  "ramzi": {
                    "canonicalSourceSha256": "b7714857369b9665fd00ed02653c47164427f98bc581483dfea92f0417b1ca2c",
                    "hintCount": 174,
                    "itemCount": 58,
                    "manifestSha256": "c480373f32a1ffbfac59ea5ae8b2bfa204f8e1fc50be38419c79e4a593e74918",
                    "nativeExportSha256": "b62d53a288c102e76ce8a425ecd1cf04959a9fad547583422c1819719dc391c0",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "ab46b97bdaf090fddd2be314c902f5a27199624a3453cceca573897a90d7b637",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "25f55280284ff0bd604c5b67704e1a1f12041e1b2dc4a7d88dc7f6edcde79722",
                  "worksheetId": "ms-g7-trn-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T86",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "d78a4f9509dd4f61b6910f6ed05f8a49",
                  "pb": "ae405a96035b40188cafa046d2796cb5",
                  "pc": "6322003fe1264207a32e58f7ea094125"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 6,
          "title": "חזקות עם מעריך טבעי",
          "description": "בסיס ומעריך, חזקת מספר שלילי, חוקי חזקות בסיסיים וסדר פעולות.",
          "group": "m12",
          "icon": "power",
          "noamTopicId": "G7-T06",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T06",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-grw-01-r1",
              "label": "חזקות — גדילה והקטנה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ce0b362ddf06467f8d4212a9ffc79cb0",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t6-a-e-ms-20261115-grw-01-r1",
                  "nativeExportSha256": "fc568746bccbdbeb01402e0feef9b9afaf6477e77572a3237c98bf93396f711b",
                  "pdfSha256": "8904453c459e0b0c613c2ccaa14ede4b5d47d3ae74b943156c41e5e45160ecf3",
                  "ramzi": {
                    "canonicalSourceSha256": "d3ed0ab79770a7aab65f0502692c3093c466505302088834c7dbc1884f935cce",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "63b7514029f1a7d7b653e9e0e5c778f088692caad191e5b1d09bbe282a76a18a",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-grw-01-r1.json",
                    "manifestSha256": "cb4c7f198fd59eb6065f35048858628fe75e59e99e4eb6cc5e3d58ee067ed905",
                    "nativeExportSha256": "fc568746bccbdbeb01402e0feef9b9afaf6477e77572a3237c98bf93396f711b",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "fc568746bccbdbeb01402e0feef9b9afaf6477e77572a3237c98bf93396f711b",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "1b83ed340beb4f6a7285e0cb4f34b0df12682808b9fdefe24507eeb2ca74684f"
                  },
                  "revision": 1,
                  "sourceSha256": "d3ed0ab79770a7aab65f0502692c3093c466505302088834c7dbc1884f935cce",
                  "worksheetId": "ms-g7-grw-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "08df4e0b868841d99006035c69da9577",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t6-b-e-ms-20261115-grw-01-r1",
                  "nativeExportSha256": "d624ac684319b2751a556b7649b58e04b951ae0dc220850d9e0ac68042ade4f5",
                  "pdfSha256": "3b485e37a3dc0cb2a9fb26c50b209593f18dd8eaa36b4ab505f380461316bf7f",
                  "ramzi": {
                    "canonicalSourceSha256": "37bf5de58c456e093b53a5445cc3d9dc7a11d7857ebbc8db487ae0fc0c3403c3",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "63b7514029f1a7d7b653e9e0e5c778f088692caad191e5b1d09bbe282a76a18a",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-grw-01-r1.json",
                    "manifestSha256": "dde3541ffdfd284af3239004bab8815e81a70ca9fd44e3d567ece9f1ce56f664",
                    "nativeExportSha256": "d624ac684319b2751a556b7649b58e04b951ae0dc220850d9e0ac68042ade4f5",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "d624ac684319b2751a556b7649b58e04b951ae0dc220850d9e0ac68042ade4f5",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "1b83ed340beb4f6a7285e0cb4f34b0df12682808b9fdefe24507eeb2ca74684f"
                  },
                  "revision": 1,
                  "sourceSha256": "37bf5de58c456e093b53a5445cc3d9dc7a11d7857ebbc8db487ae0fc0c3403c3",
                  "worksheetId": "ms-g7-grw-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "7ce52cd98765448d8698554323eb8376",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t6-c-e-ms-20261115-grw-01-r1",
                  "nativeExportSha256": "89187c675b7393ce1b3f58778474546ad8ff4900f0d7a0e6284875dd5fa4e382",
                  "pdfSha256": "957e3923ab6473a77db89f29689710ca7c543bd4e1c795a4ad0df69b6885a092",
                  "ramzi": {
                    "canonicalSourceSha256": "25571ca459a0c907ea412c45dd544123d25231d0cf47693a9cdca2c9468fd181",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "63b7514029f1a7d7b653e9e0e5c778f088692caad191e5b1d09bbe282a76a18a",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-grw-01-r1.json",
                    "manifestSha256": "8c8578fc38ec7f157fb392ef28a3e02dce5d38727650e3f72da15de7a77ef2e0",
                    "nativeExportSha256": "89187c675b7393ce1b3f58778474546ad8ff4900f0d7a0e6284875dd5fa4e382",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "89187c675b7393ce1b3f58778474546ad8ff4900f0d7a0e6284875dd5fa4e382",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "1b83ed340beb4f6a7285e0cb4f34b0df12682808b9fdefe24507eeb2ca74684f"
                  },
                  "revision": 1,
                  "sourceSha256": "25571ca459a0c907ea412c45dd544123d25231d0cf47693a9cdca2c9468fd181",
                  "worksheetId": "ms-g7-grw-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T61",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ce0b362ddf06467f8d4212a9ffc79cb0",
                  "pb": "08df4e0b868841d99006035c69da9577",
                  "pc": "7ce52cd98765448d8698554323eb8376"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-g7-pow-01-r1",
              "label": "חזקות — סימון, סדר פעולות ובסיס מכוון · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "f43aebdaa54b401b98f36fbe412b26ed",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t6-a-e-ms-20261117-g7-pow-01-r1",
                  "nativeExportSha256": "3cfb13d47f37b016c3da86408553f72ffaa40aba7f581f19c510973a693fe07a",
                  "pdfSha256": "9e6b17c13764f34b296bab09932b2510bdd60520d6234e1b95ec2420ab06668b",
                  "revision": 1,
                  "sourceSha256": "855915e5e5162b7dda04aa5ad7e2c9d4bf0e9f10720ac6410a0db54f88641e01",
                  "worksheetId": "ms-g7-pow-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "513043959765491587c1142fd5df11c0",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t6-b-e-ms-20261117-g7-pow-01-r1",
                  "nativeExportSha256": "b8e168566279500b584c94136b84e14be620ed514102380f309a76e2cfc7134c",
                  "pdfSha256": "4aea1b8020af9a78c7fe5f5ca21eb83c190364a011fd0e17ad45a561552b92b7",
                  "revision": 1,
                  "sourceSha256": "8f60770e4e22ec16f00246b317cc00470bbcb5a1777c680a16fef331a9e3c58a",
                  "worksheetId": "ms-g7-pow-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "78e939c9b053490e8407b107784ed450",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t6-c-e-ms-20261117-g7-pow-01-r1",
                  "nativeExportSha256": "861fb70208504223dfa88adaa98b05bed1fc2967f0a3fe7f3d508f40be332a1a",
                  "pdfSha256": "2aef3a40d17833187b11b49a7a946dfbe046f3d451296e659eeac2a1d92f0deb",
                  "revision": 1,
                  "sourceSha256": "a80e0325406e62484795bdb370edd8fbd412b249d0e4ce5ddd13279cbc619ddc",
                  "worksheetId": "ms-g7-pow-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T79",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "f43aebdaa54b401b98f36fbe412b26ed",
                  "pb": "513043959765491587c1142fd5df11c0",
                  "pc": "78e939c9b053490e8407b107784ed450"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 7,
          "title": "שורש ריבועי",
          "description": "משמעות השורש הריבועי, שורשים של ריבועים שלמים, אומדן והקשר לשטח הריבוע.",
          "group": "m12",
          "icon": "root",
          "noamTopicId": "G7-T07",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T07",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-root-01-r1",
              "label": "שורש ריבועי חיובי ואומדן שורש · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "f83235f7496948fdb9c010dcffd2df7c",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t7-a-e-ms-20261117-root-01-r1",
                  "nativeExportSha256": "2ca1b125db1a060f9d7da46384c5290c532679e2f1c1e467694cae8be499d637",
                  "pdfSha256": "1dc82e652005d216501c766dff90592668966f92b89f0b1dbee4e9a61c89cfc4",
                  "revision": 1,
                  "sourceSha256": "43a15143e946e0effb494f4cd0047a505f9dccd9fc35a4348bb11d6c7af5d5cd",
                  "worksheetId": "ms-g7-root-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "485502f803114ead8e73dfb13acb1091",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t7-b-e-ms-20261117-root-01-r1",
                  "nativeExportSha256": "d0b204c0f561d1704bb586ce6790b1ef87c21c40953042b2823f7c3f308e584d",
                  "pdfSha256": "c6ec451b834d397354c57f22fba7e0235665b6e69c12c5ba9972cf08a88ed2c2",
                  "revision": 1,
                  "sourceSha256": "48ff329b6e59846d2441224c007bb67f37c3288e641a76cfbcabb29aefd259ce",
                  "worksheetId": "ms-g7-root-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3f599b5c72284e42959eb866c4d23a6c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t7-c-e-ms-20261117-root-01-r1",
                  "nativeExportSha256": "9841d5ee2810fd126b32ac655717e89e229f36141ef4bbff8643198018563afc",
                  "pdfSha256": "e9cea85908b13771759ce56cd466e9952ec1416b89dab5618ecda9468446cfdc",
                  "revision": 1,
                  "sourceSha256": "4ec1778347619fa865681d80f52dd00710587b6a56c966b244f356f005942f08",
                  "worksheetId": "ms-g7-root-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T78",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "f83235f7496948fdb9c010dcffd2df7c",
                  "pb": "485502f803114ead8e73dfb13acb1091",
                  "pc": "3f599b5c72284e42959eb866c4d23a6c"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 18,
          "title": "שטח מלבן וריבוע — העמקה",
          "description": "חישובי שטח, מציאת צלע חסרה, יחידות שטח ובעיות מורכבות.",
          "group": "m12",
          "icon": "gridrect",
          "noamTopicId": "G7-T18",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T18",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-rsc-01-r1",
              "label": "שטח והיקף של מלבן וריבוע — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "81fbcf9f34e2473aac82467d74fd1466",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t18-a-e-ms-20261115-rsc-01-r1",
                  "nativeExportSha256": "cd67b548cb0e6383a620700cb317a5b58362a0686c9ea06deb21f6ac707ea66b",
                  "pdfSha256": "1d323006d7392aa7b2f5deaa6eac58ec658fa8e99407f094b5b367d112ce79c1",
                  "revision": 1,
                  "sourceSha256": "aaf6db1994d37f567d801f51d7ed4fef0428aa9a98f1fdd612dc7b2b64df326c",
                  "worksheetId": "ms-g7-rsc-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "77c2e0ac02ad43f3b6692e7f1fc53ca3",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t18-b-e-ms-20261115-rsc-01-r1",
                  "nativeExportSha256": "fc30a91a8b80a7ab1388aa275ea7b4f14a4ce58cf0683638ebd3efc0610c5c80",
                  "pdfSha256": "d47d71dc1aba20eed39709e7a8d086204b8adb48ea9e8e519dbd8bb56d52d2a4",
                  "revision": 1,
                  "sourceSha256": "8ddcdcf08a3aac3bf6a4993d57933798999854b274197df7e51ac0988bb3678b",
                  "worksheetId": "ms-g7-rsc-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c8cc14aad06b4fd394caea61571c44a1",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t18-c-e-ms-20261115-rsc-01-r1",
                  "nativeExportSha256": "3f74d027d5b337635fb39165a536c0b12d4e5a6f3fe1a4980857e882e317cc31",
                  "pdfSha256": "5bfc796d7cee59b945029771469473798fafec5753bfdb8700685e5df4ad27c0",
                  "revision": 1,
                  "sourceSha256": "7dd37a7e355576c5d6e5ebb5ef5c4443b2f0e6ba47896c3dcd9d0245775a8aeb",
                  "worksheetId": "ms-g7-rsc-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T74",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "81fbcf9f34e2473aac82467d74fd1466",
                  "pb": "77c2e0ac02ad43f3b6692e7f1fc53ca3",
                  "pc": "c8cc14aad06b4fd394caea61571c44a1"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 19,
          "title": "שטח משולש — העמקה",
          "description": "בסיס והגובה המתאים לו, גבהים במשולש קהה־זווית וחישובי שטח הפוכים.",
          "group": "m12",
          "icon": "tridash",
          "noamTopicId": "G7-T19",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T19",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-atq-01-r1",
              "label": "שטח משולש ומרובע שאלכסוניו מאונכים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "e69ccc7e9e9346669ae8bdb7b8acce83",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t19-a-e-ms-20261115-atq-01-r1",
                  "nativeExportSha256": "366b30f0257764194438d1e15f8f290e0efdd4521997524851ae7dcbcecbbd88",
                  "pdfSha256": "9ef6a3a5bda350375fde995e4e646111830dada138ac9a37d459ff9e415fc023",
                  "revision": 1,
                  "sourceSha256": "fdd5970e91aa94f1821e8fc46fb7504cc12b5c55481420447016d1cc5416e7e0",
                  "worksheetId": "ms-g7-atq-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f2eb2d3db12c4e70a9d47b8ff51b53f4",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t19-b-e-ms-20261115-atq-01-r1",
                  "nativeExportSha256": "d0fe6b8c0672f33e6dd7bb9ed9ce9fb7c9e3a1234d7dccd01f39e5fe34927ffb",
                  "pdfSha256": "8045a72cf4916c472d5eab9d59a7f58b7ddb397736eb7ba8050c61baeab4418c",
                  "revision": 1,
                  "sourceSha256": "1c745d476ddedba065f9b9ffa16834934ff7c7170aa964b55512948275a7feec",
                  "worksheetId": "ms-g7-atq-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "7580de19cf604ce39b57c885cbac98a6",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t19-c-e-ms-20261115-atq-01-r1",
                  "nativeExportSha256": "6f18ca22ca95bd42e72dd350b85a82d6a57d68a7ac69ec2db1d688589761e78c",
                  "pdfSha256": "4b7df6d2e09c7e099d4bbfafe3fc9b9a201f87abd848ba82fa4ec34bcf54da23",
                  "revision": 1,
                  "sourceSha256": "4ed7887c1455d03063b9b8dce7dcd0d38fea8652a695ff188177d8cd288a0b43",
                  "worksheetId": "ms-g7-atq-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T57",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "e69ccc7e9e9346669ae8bdb7b8acce83",
                  "pb": "f2eb2d3db12c4e70a9d47b8ff51b53f4",
                  "pc": "7580de19cf604ce39b57c885cbac98a6"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 22,
          "title": "משתנים וביטויים אלגבריים — שפה ומידול",
          "description": "מעבר מתיאור מילולי לביטוי אלגברי, משמעות המשתנה ומידול מצבים מהחיים.",
          "group": "m12",
          "icon": "box_eq",
          "noamTopicId": "G7-T22",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T22",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-alg-01-r1",
              "label": "משתנים וביטויים אלגבריים — שפת הביטויים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b376976911234b758027329c9ea05cbf",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t22-a-e-ms-20261115-alg-01-r1",
                  "nativeExportSha256": "6368fcc065859f822b490c3275edfb2ef780840b23f5ad8dc7265d6681f3ed03",
                  "pdfSha256": "a54c97a44fd1317d6b10497252e22c41884573bcd4ccb864ab000f6675eefe2e",
                  "ramzi": {
                    "canonicalSourceSha256": "0c61cc2769c35c1aee06dafd571662ba4153c2eaa0f601c49a8c844981903edf",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "786517e897579a3d86b59e41dd9c39c9819f5560a2a6bb40a804e785929da58b",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-alg-01-r1.json",
                    "manifestSha256": "dcab3c53c142380b6ee668674a321ec5248b01c1d6eb17bd8f670d2c038674e3",
                    "nativeExportSha256": "6368fcc065859f822b490c3275edfb2ef780840b23f5ad8dc7265d6681f3ed03",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "6368fcc065859f822b490c3275edfb2ef780840b23f5ad8dc7265d6681f3ed03",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "d76b79edcd0b62fdf1ef918550a0dfb564c1cffa02607292299243dc1f5124e0"
                  },
                  "revision": 1,
                  "sourceSha256": "0c61cc2769c35c1aee06dafd571662ba4153c2eaa0f601c49a8c844981903edf",
                  "worksheetId": "ms-g7-alg-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b6a76fb3eccd477b9788958efefbded2",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t22-b-e-ms-20261115-alg-01-r1",
                  "nativeExportSha256": "bb565c626d77abaf5fd89d9b6c0762c16ff5e245735f523eeaf361448aa07765",
                  "pdfSha256": "30a29943c91cc3e8571a76692f00e7d870164defded7ad33e508626412a87598",
                  "ramzi": {
                    "canonicalSourceSha256": "a91b659f2b0c995d74b3df9cb6325d44041197af4e65e312a3122c58218cf52a",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "786517e897579a3d86b59e41dd9c39c9819f5560a2a6bb40a804e785929da58b",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-alg-01-r1.json",
                    "manifestSha256": "f5847586e8d397135a2f4399713fcc17c4e9fd4bc3c573cf4012e58a51a3ea98",
                    "nativeExportSha256": "bb565c626d77abaf5fd89d9b6c0762c16ff5e245735f523eeaf361448aa07765",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "bb565c626d77abaf5fd89d9b6c0762c16ff5e245735f523eeaf361448aa07765",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "d76b79edcd0b62fdf1ef918550a0dfb564c1cffa02607292299243dc1f5124e0"
                  },
                  "revision": 1,
                  "sourceSha256": "a91b659f2b0c995d74b3df9cb6325d44041197af4e65e312a3122c58218cf52a",
                  "worksheetId": "ms-g7-alg-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "0fe476657595498194b93cdc46e39e5f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t22-c-e-ms-20261115-alg-01-r1",
                  "nativeExportSha256": "400122554c711f4170f9ae3ef52c43625ba911cbb70eba9bd2e3bfb2171bcada",
                  "pdfSha256": "fe5923fe5f82985dbde4090063335c8c19e05467ab083388a35ab4105dc75540",
                  "ramzi": {
                    "canonicalSourceSha256": "5f1d9a0c450f287656cf1b6a9a540dab2c8d3c9ed724fd9922c8b4b8749e5b73",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "786517e897579a3d86b59e41dd9c39c9819f5560a2a6bb40a804e785929da58b",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-alg-01-r1.json",
                    "manifestSha256": "6332bdd5a3a8ca810813302e6210a1959b93e039ab0ac3750309288a017779de",
                    "nativeExportSha256": "400122554c711f4170f9ae3ef52c43625ba911cbb70eba9bd2e3bfb2171bcada",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "400122554c711f4170f9ae3ef52c43625ba911cbb70eba9bd2e3bfb2171bcada",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "d76b79edcd0b62fdf1ef918550a0dfb564c1cffa02607292299243dc1f5124e0"
                  },
                  "revision": 1,
                  "sourceSha256": "5f1d9a0c450f287656cf1b6a9a540dab2c8d3c9ed724fd9922c8b4b8749e5b73",
                  "worksheetId": "ms-g7-alg-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T87",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b376976911234b758027329c9ea05cbf",
                  "pb": "b6a76fb3eccd477b9788958efefbded2",
                  "pc": "0fe476657595498194b93cdc46e39e5f"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-alg-05-r1",
              "label": "ביטוי אלגברי לחוקיות בסדרה וכינוס איברים בשני משתנים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "770cbafac9ae4a4f8238b779f8f6eb6f",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t22-a-e-ms-20261117-alg-05-r1",
                  "nativeExportSha256": "90653eb94693c1ce946f935791c74978ded511eeddf1ddad232de70290258e14",
                  "pdfSha256": "5c4c09520fe7711a12001297024912ff2388b3de2e0ba401767d56b7749c6708",
                  "revision": 1,
                  "sourceSha256": "8aea6f0d409ecc7c7e7a9699f77f999c3355b1960dfa8332e814def9f6bcd4c5",
                  "worksheetId": "ms-g7-alg-05-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "1cf0a9ab309d4e189a1029b1a5b6fbef",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t22-b-e-ms-20261117-alg-05-r1",
                  "nativeExportSha256": "bc5ba56454ef6b8a2d1ec94eebc98f6f8afec522c74134e23218e37db5d3cba3",
                  "pdfSha256": "ee19ba9f0749105638a4eb30ab845434220066ed0becd8fb98a088b069a10a93",
                  "revision": 1,
                  "sourceSha256": "1cbc59d1cbe84ca31fda9c7c95807a4a230fdb12265b82f37f8b3c8384a6a37e",
                  "worksheetId": "ms-g7-alg-05-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2f3e68107653463b94fefeb5c99d86b0",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t22-c-e-ms-20261117-alg-05-r1",
                  "nativeExportSha256": "c1783a53367e320f5d484ff13bd43d10ed923e7934d512831f405f04d224cf64",
                  "pdfSha256": "3f871b3e25d7ab0cf3d985b6bbd7a7512312adf103e546764140895dd0a381d8",
                  "revision": 1,
                  "sourceSha256": "8e70df055fc6b45af7657c923cddcb3aa47abe6e30e79ce0edb859a2cc7aabf9",
                  "worksheetId": "ms-g7-alg-05-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T105",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "770cbafac9ae4a4f8238b779f8f6eb6f",
                  "pb": "1cf0a9ab309d4e189a1029b1a5b6fbef",
                  "pc": "2f3e68107653463b94fefeb5c99d86b0"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 23,
          "title": "הצבה בביטויים אלגבריים",
          "description": "הצבת ערכים חיוביים ושליליים, חישוב ערך הביטוי והשוואה בין ביטויים.",
          "group": "m12",
          "icon": "arrowbox",
          "noamTopicId": "G7-T23",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T23",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-sub-01-r1",
              "label": "הצבה בביטויים אלגבריים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "1a203fe6bd8245009fb7ea8bb20ddfa1",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t23-a-e-ms-20261122-g7-sub-01-r1",
                  "nativeExportSha256": "b91f21f0631c05fadda05216547c3f7bbbee6a7332cb172d8cde2149290a5c78",
                  "pdfSha256": "9a5a5fe7f98e8196e1a756e6501f246276269da1a49dc67033fd9ad9d0c38270",
                  "revision": 1,
                  "sourceSha256": "1debedb92c9153ce8a3e4c2d2b7c4cb448991371ed83580f481ec952bbafc68a",
                  "worksheetId": "ms-g7-sub-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "7c5ae088b58a4276a1198c4c8bdd6861",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t23-b-e-ms-20261122-g7-sub-01-r1",
                  "nativeExportSha256": "c06e1c83f1cb34ae80334568449b9c66e67f5970c48fd357076be0ca3d3ef581",
                  "pdfSha256": "f81bc9e32bc374a218a273b1d6b1ce94599ad5dc5d617b40e3e556a4152f431f",
                  "revision": 1,
                  "sourceSha256": "279a1293640145a2cdae7bc25584614978f430e3794efab3571415f0cf1ab960",
                  "worksheetId": "ms-g7-sub-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "09d00b994d9f4e5baae06601a9eebdad",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t23-c-e-ms-20261122-g7-sub-01-r1",
                  "nativeExportSha256": "56fe8d1901f8afdaaaaf14896f27a41840eaacba785fd32280f000ab9094665f",
                  "pdfSha256": "7585baaecfc392be6f53c7cd459c5330f700061e359a2c6f4a0dd3890f630b51",
                  "revision": 1,
                  "sourceSha256": "da7fa32cdc8eb544d6ba43c8fb78c5ce4cfcead34cf5a77a4f1cdbe4d2232d21",
                  "worksheetId": "ms-g7-sub-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T122",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "1a203fe6bd8245009fb7ea8bb20ddfa1",
                  "pb": "7c5ae088b58a4276a1198c4c8bdd6861",
                  "pc": "09d00b994d9f4e5baae06601a9eebdad"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 21,
          "title": "חוקיות",
          "description": "זיהוי חוקיות בסדרות ובתבניות, ניסוח הכלל במילים ובביטוי אלגברי, מציאת איבר כללי והמשך הסדרה.",
          "group": "m01",
          "icon": "steps",
          "noamTopicId": "G7-T21",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T21",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-pat-01-r1",
              "label": "חוקיות בסדרות ובתבניות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "2b3da3d0994c4928b354e003ed816d68",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t21-a-e-ms-20261122-g7-pat-01-r1",
                  "nativeExportSha256": "2d0014eb8106bd52cb582969a6288d96b8b55455e6629490979c14a20c1d37ab",
                  "pdfSha256": "1e637dcaa935e96ebbf401fa80c93c1b42a9845be01a8bc05013b4d502fa3f6c",
                  "revision": 1,
                  "sourceSha256": "ada14866d201ab38c0d024285beecbdb5271c24969b44bd0cc3628800f4fda04",
                  "worksheetId": "ms-g7-pat-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "0066211e451948d8adc819fa7bdb7d37",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t21-b-e-ms-20261122-g7-pat-01-r1",
                  "nativeExportSha256": "5651b057686240ef7c91827ee3295c447bff8c51fd6c9647fbb8fbe8fc68286b",
                  "pdfSha256": "317f31e799a17c7327792492093f8af3ba36c6eaa8988a745ed95e3026d85614",
                  "revision": 1,
                  "sourceSha256": "f92cbe52efa116bbfb170d44e1afa42d8929b970e2ed9992b8e2cd2f35dab1b7",
                  "worksheetId": "ms-g7-pat-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "8e900d02bab045b3bb661547dc0f41ac",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t21-c-e-ms-20261122-g7-pat-01-r1",
                  "nativeExportSha256": "d1c4fac2719f0e721e07bed1e2d259c2a5be6539e951319eeb6560602cb04e32",
                  "pdfSha256": "40afebd768ad59d0ebea90ee4c0d4665a18c0d2e2b558eb64004db3bfef8416b",
                  "revision": 1,
                  "sourceSha256": "293edf7879f57646c7725234de9fca2b95311fd20edf394f53764900faaf67ab",
                  "worksheetId": "ms-g7-pat-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T123",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "2b3da3d0994c4928b354e003ed816d68",
                  "pb": "0066211e451948d8adc819fa7bdb7d37",
                  "pc": "8e900d02bab045b3bb661547dc0f41ac"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 29,
          "title": "שוויון ביטויים חלק 1 — כינוס ופילוג",
          "description": "איברים דומים, כינוס איברים, חוק הפילוג ובדיקת שקילות בין ביטויים.",
          "group": "m01",
          "icon": "branch",
          "noamTopicId": "G7-T29",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T29",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-alg-03-r1",
              "label": "כינוס איברים דומים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "f8e4149d737746489f3866c6e9bfa807",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t29-a-e-ms-20261117-alg-03-r1",
                  "nativeExportSha256": "a0d1298a1299494d76a7f08f9f7b3bb56c1cfbe413dbeddcad78956d68d7d152",
                  "pdfSha256": "c4a3fda219a4a3a361277889d0d6d3186eb1908d9ee767f7179ad15e5d8eaa22",
                  "revision": 1,
                  "sourceSha256": "dfb5eba797c01557b8c182804fe874005ef87a23446278795d54ad96689238ec",
                  "worksheetId": "ms-g7-alg-03-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "54f64a4bda964c9d940858a150e05f9e",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t29-b-e-ms-20261117-alg-03-r1",
                  "nativeExportSha256": "d88ba4a1ccc471476918c3a056129bea29409852f4f12060b443ce9b745c0857",
                  "pdfSha256": "8a00250f6779da6f6915be9bc5d34ae1118e24b0e49561795c2a44ed7d69dec0",
                  "revision": 1,
                  "sourceSha256": "355f500c853bc59262ca11052c75b4655bc75eaab833d2ade7566c3aaa941348",
                  "worksheetId": "ms-g7-alg-03-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "55bae24cc20746aa8375617301ab29f0",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t29-c-e-ms-20261117-alg-03-r1",
                  "nativeExportSha256": "4d4b7b643cf9caae35476113a2f72fd0771c4443c4b6021a0e854ba4d9c27d81",
                  "pdfSha256": "b825b13f45fa3f76d15695d7b8755042abff144e0ba1adc797d07fb0918ede6d",
                  "revision": 1,
                  "sourceSha256": "f14818a3f225989f4565cc309f9de8f3e8de04387bec96cd7c026c17bf8f0448",
                  "worksheetId": "ms-g7-alg-03-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T96",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "f8e4149d737746489f3866c6e9bfa807",
                  "pb": "54f64a4bda964c9d940858a150e05f9e",
                  "pc": "55bae24cc20746aa8375617301ab29f0"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-alg-02-r1",
              "label": "שוויון בין ביטויים אלגבריים (זהות) · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "319c5231e7934fa9b025150f23c373b0",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t29-a-e-ms-20261117-alg-02-r1",
                  "nativeExportSha256": "a53e4942857cf8dacef1e2a4fac2948f0ab053af345049d223880c0f2ebb8bc3",
                  "pdfSha256": "6ef29e63964fdca04e90f3fd72c97ee3f532ecec14f0240c2e8c644e5d8e1786",
                  "revision": 1,
                  "sourceSha256": "8fdc147170ba7a3833a6c3ca3347be7ab01ea342f1a265e5a1f919d809ddc175",
                  "worksheetId": "ms-g7-alg-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "86e1d6f0c0fd46e98e7338617d68e7b1",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t29-b-e-ms-20261117-alg-02-r1",
                  "nativeExportSha256": "1f3bf17d166f1770d59e16886eda251166c5ef28d1ba0547b75621271a3333fb",
                  "pdfSha256": "f37e7bcfa73d9d10bd27cf3b20faaee2fa08dd8d708bba4a197e4c86bb535569",
                  "revision": 1,
                  "sourceSha256": "356d863b960b83f990ade50ae0c3486ff7edc303562f8a8435c5a7c0163e03b6",
                  "worksheetId": "ms-g7-alg-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c9038f10d45b49b4b6bb4fe3465f0a52",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t29-c-e-ms-20261117-alg-02-r1",
                  "nativeExportSha256": "d3cde7c895e5689ccb8b948fde9b28a9ddb2d77ce172b3d64c81d9d9ee5782f7",
                  "pdfSha256": "341f100054527c94b9e8f853ac11b575a02fe8b2b42cf79f21f7a4548875fa48",
                  "revision": 1,
                  "sourceSha256": "ca0b19916e5adb690342df70edfc97daa922c4d917dba332c6e2537028f7ef7d",
                  "worksheetId": "ms-g7-alg-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T95",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "319c5231e7934fa9b025150f23c373b0",
                  "pb": "86e1d6f0c0fd46e98e7338617d68e7b1",
                  "pc": "c9038f10d45b49b4b6bb4fe3465f0a52"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-alg-04-r1",
              "label": "חוק הפילוג בביטויים אלגבריים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ad7e74e374e64f9a8ce3c2e324246cec",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t29-a-e-ms-20261117-alg-04-r1",
                  "nativeExportSha256": "8bb47fe83db56f24ceb140088ffe15fd35efaaf49f76b26516ca031c6434cf23",
                  "pdfSha256": "8bf85637db62d64004c1fc1540bff03936e6e878b92245f0d11b81014913c461",
                  "revision": 1,
                  "sourceSha256": "c10916a9738c3924a6b7d444e24c6d6fe369e72e4eda202efc3cb1ff8a45dfae",
                  "worksheetId": "ms-g7-alg-04-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "5cc5e48809ab464fb6f18c00815b322a",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t29-b-e-ms-20261117-alg-04-r1",
                  "nativeExportSha256": "9cee0a16c2add3e6069ab048b047522f567aeba942dba3df8e2a04a51dd5b4e9",
                  "pdfSha256": "1ed1a7a8efb3405b4f80c1fb9ea8ea5207bf67e15d3ff92317cd226b25e2507b",
                  "revision": 1,
                  "sourceSha256": "f9d6a6916e7fdc0ecc50aadb52070c7d3a069ce7c4f915c9cb683108a1275546",
                  "worksheetId": "ms-g7-alg-04-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "7fbc776112514266baabbd208a35a9bc",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t29-c-e-ms-20261117-alg-04-r1",
                  "nativeExportSha256": "84a82e9618fbe9df0f9afbe595e5cf96234c7d6281f3c62a3df5ad3da78487e3",
                  "pdfSha256": "d424c3e7cc04521978f8cb6abc5cd719a6371288ca1da8c047bc00da1d5f267a",
                  "revision": 1,
                  "sourceSha256": "3428f2ffde3a56554eb737de38e7307bbe49163529934e2799fb36d325373fd9",
                  "worksheetId": "ms-g7-alg-04-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T97",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ad7e74e374e64f9a8ce3c2e324246cec",
                  "pb": "5cc5e48809ab464fb6f18c00815b322a",
                  "pc": "7fbc776112514266baabbd208a35a9bc"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 20,
          "title": "תיבה וקובייה",
          "description": "מבנה התיבה והקובייה, פריסה, שטח פנים, נפח ויחידות מידה.",
          "group": "m01",
          "icon": "cube",
          "noamTopicId": "G7-T20",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T20",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-sol-01-r1",
              "label": "תיבה וקובייה: מבנה, פריסה, שטח פנים ונפח · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "f55d140f6b1a4dc2ad748cf517f330e4",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t20-a-e-ms-20261118-sol-01-r1",
                  "nativeExportSha256": "48530698cbdb1f913287b372612928d9172330d3676278aaa0c3cbf1a2f76a8b",
                  "pdfSha256": "b8cf86b5a1ae29ef9d6c9a09aeaf03ff9f94e4f2e0ac35e01ee5c28a3a913be9",
                  "revision": 1,
                  "sourceSha256": "d33e59c3a522e72f94994000f85aa9bb995c155b9ff5f7f213fd457ee6e071b2",
                  "worksheetId": "ms-g7-sol-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "df43b2fd2f1a403a9aa23a03546f8056",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t20-b-e-ms-20261118-sol-01-r1",
                  "nativeExportSha256": "ee195118f9a49a8e2f929e8257afc32e385e76931ab67482994429d6c43a5674",
                  "pdfSha256": "b09f90d8409cb304259f0bffd4c30239fd84504713583b0a2cc0968f294a80be",
                  "revision": 1,
                  "sourceSha256": "2ea1dc1d03a19487f37010ede128c63640a5eb2f1008692df97a30790c4e154c",
                  "worksheetId": "ms-g7-sol-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2ef19184204d42f1872b63251560d7fc",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t20-c-e-ms-20261118-sol-01-r1",
                  "nativeExportSha256": "c47cdcd4a04022b7505a1ef40fd87170cf0536c550f21c1831367ff0e2d7fa04",
                  "pdfSha256": "286fa9eff549d678fbfece88ab139a96cdbded2f15579a75d07870139bf29ca5",
                  "revision": 1,
                  "sourceSha256": "bbd2076d40b03bc78077006e2e5ce38b31224d15dd21b0ad977ba403c46592b8",
                  "worksheetId": "ms-g7-sol-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T92",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "f55d140f6b1a4dc2ad748cf517f330e4",
                  "pb": "df43b2fd2f1a403a9aa23a03546f8056",
                  "pc": "2ef19184204d42f1872b63251560d7fc"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-crt-01-r1",
              "label": "שורש שלישי ושינוי מידות בקובייה, בתיבה ובמנסרה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "82bbbec709fe4f489c8ee20b005b7b70",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t20-a-e-ms-20261118-crt-01-r1",
                  "nativeExportSha256": "60f2e3bfa4293eafef8f8097ddc40873582029d0e0ef7870fc874c06ec1cb28d",
                  "pdfSha256": "6a06e4f89b857c98e482788fce78e02446a11d08cb43789d017629126ae26b1d",
                  "revision": 1,
                  "sourceSha256": "33bf4ff6417f043f5eb2ca9fe82eed2315dd7877b54c97ee385977114047885f",
                  "worksheetId": "ms-g7-crt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "8b322fc66e4b476db1b742532a1b46b3",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t20-b-e-ms-20261118-crt-01-r1",
                  "nativeExportSha256": "ca359f4e550b69812c80d75e6d3f8f20de565c44d69f6eec81c6ebaef646e5c4",
                  "pdfSha256": "e62fd9d386b7bd2ad0dcbf9d4cd5b0c1fb1d5343d131f04bd34db693d0724bdd",
                  "revision": 1,
                  "sourceSha256": "08727a5996c595f7321069d61a47feaf1cef6bd75812758ee4cee4a22c9ab419",
                  "worksheetId": "ms-g7-crt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "01a221982ed64475bc84d73048e08bde",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t20-c-e-ms-20261118-crt-01-r1",
                  "nativeExportSha256": "fe64287a08a9ef1d5fb649e0b92f756bc0d16b15270f8eb9e7fba3f93746443f",
                  "pdfSha256": "7d7017da20f932e229b9dc1e925f75971f3289fc34fb955000051d35f3840ec0",
                  "revision": 1,
                  "sourceSha256": "1253d6e3a6aaab5f83c098eceb74ab7f98d1c27e95d58e9c8382d6bbef65530f",
                  "worksheetId": "ms-g7-crt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T103",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "82bbbec709fe4f489c8ee20b005b7b70",
                  "pb": "8b322fc66e4b476db1b742532a1b46b3",
                  "pc": "01a221982ed64475bc84d73048e08bde"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 24,
          "title": "איסוף וקריאת מידע",
          "description": "איסוף נתונים, ארגון בטבלה, קריאת דיאגרמות והסקת מסקנות.",
          "group": "m01",
          "icon": "table",
          "noamTopicId": "G7-T24",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T24",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-dat-01-r1",
              "label": "איסוף וארגון נתונים: טבלאות שכיחות ובדיקת נתונים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "33727d26b4144b479d4d1747021a6748",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t24-a-e-ms-20261117-dat-01-r1",
                  "nativeExportSha256": "6bb1cfb9c63a341eb5eac7cc752420e35689fc05907df7161207efaad6a53013",
                  "pdfSha256": "fdf62835b078dd20ae1644da10a63c408275af710d20451f3909eb26348f83ea",
                  "revision": 1,
                  "sourceSha256": "032d0364f2aabcf39a3330ecfb0e829e28eca99fa656913015e76b238e766c44",
                  "worksheetId": "ms-g7-dat-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "16327a5ffa004c64a8e30e7464844218",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t24-b-e-ms-20261117-dat-01-r1",
                  "nativeExportSha256": "4c37e9ed91fee6e91e425a6f6fb7fc4de0bfd7ff7770be89dbf43996237029c8",
                  "pdfSha256": "d3cddbf99e1b7a1190c098591a023b34f4b87db42de62e6df1a9e6e03f44f252",
                  "revision": 1,
                  "sourceSha256": "2abc0ad0ba52979ca7d30a674daaadf1788a305566af130a2f09c26da1b8b6f3",
                  "worksheetId": "ms-g7-dat-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "40c7eaf9fe8f41f5a10731918f71a41b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t24-c-e-ms-20261117-dat-01-r1",
                  "nativeExportSha256": "2c73cd3c1e54c3d3d9440c1f148ad61c6ceb0f42974878d3eebead9359a721f1",
                  "pdfSha256": "2639db5fdf4f9f9a729e2e228e883af60df709e7a8bd0705d25b6368284d2d70",
                  "revision": 1,
                  "sourceSha256": "901504a37942264caed7f7511a378593aef79ef05cf47603ed7b8d061c92259d",
                  "worksheetId": "ms-g7-dat-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T64",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "33727d26b4144b479d4d1747021a6748",
                  "pb": "16327a5ffa004c64a8e30e7464844218",
                  "pc": "40c7eaf9fe8f41f5a10731918f71a41b"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 25,
          "title": "שכיחות",
          "description": "טבלת שכיחות, השכיח, קריאת נתונים והצגתם בדיאגרמה.",
          "group": "m02",
          "icon": "tally",
          "noamTopicId": "G7-T25",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T25",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261121-frq-02-r4",
              "label": "טבלת שכיחות, שכיח ודיאגרמת נקודות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "d1c095409f6b44c5b4b2b80493a5ec50",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t25-a-e-ms-20261121-frq-02-r4",
                  "nativeExportSha256": "8a74c1904761f2008460c2a041befe75b0ab5ef8fc78bea45df55ba9477adf03",
                  "pdfSha256": "9b10e77d9654ca1e6b106c276718c281293200c10edcaa59dbde4bbb4dcb70bb",
                  "revision": 4,
                  "sourceSha256": "1403997ffc82cfeb476fb0744c33689e87c1e4ef11a31260f70b14f97b907a6a",
                  "worksheetId": "ms-g7-frq-02-a-r4"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "e1a2834fb3a14ca1be9d8fd85219100f",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t25-b-e-ms-20261121-frq-02-r4",
                  "nativeExportSha256": "16562bc9c16ed0e8d55aaabda99123b5d019043ada3d8efa94d8ff1abab15750",
                  "pdfSha256": "bd8b06a12136d96c2101d91a6ff1ec7e8f6cf321a35f6ff9b68440899922cd95",
                  "revision": 4,
                  "sourceSha256": "0b6d06da34142483d2773a2cd19098aa58077024d4c370368513b3de55b71dc8",
                  "worksheetId": "ms-g7-frq-02-b-r4"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "b2ac6fabde404b3d87570154b77c7b34",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t25-c-e-ms-20261121-frq-02-r4",
                  "nativeExportSha256": "57fa917fa8d60adc5eaa20c6bc179f7d1e9bfd335e1b7997756276aea559cc18",
                  "pdfSha256": "375984472e2a596da4a40626caa0ae25889e6fbd7ab6b9d84f6744b57e0cbb5e",
                  "revision": 4,
                  "sourceSha256": "482852e309f1672146d631f3d2e8ed0f36c491534b99dd4abc890d18eaf09c1e",
                  "worksheetId": "ms-g7-frq-02-c-r4"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T136",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "d1c095409f6b44c5b4b2b80493a5ec50",
                  "pb": "e1a2834fb3a14ca1be9d8fd85219100f",
                  "pc": "b2ac6fabde404b3d87570154b77c7b34"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 26,
          "title": "שכיחות יחסית חלק 1 — היכרות",
          "description": "חישוב שכיחות יחסית בשבר, בעשרוני ובאחוזים והשוואה בין קבוצות.",
          "group": "m02",
          "icon": "percent",
          "noamTopicId": "G7-T26",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T26",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-frq-01-r1",
              "label": "טבלאות שכיחות ושכיחות יחסית — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "941793a9b6614849bd5b7465c894ba87",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t26-a-e-ms-20261115-frq-01-r1",
                  "nativeExportSha256": "afb1bb278a4d3ddf999e237ee467e8e4e554bf55944e5f11ef18853bcd853670",
                  "pdfSha256": "b2aea9500e62220cd66322cb775b4db49b52234bbaa18a80680c257c33514a75",
                  "ramzi": {
                    "canonicalSourceSha256": "8653139a9fb4dd89b763a20f8e93c0881358a7fe486312be20c972d5f9b31b42",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "b337e9c12b0622a135b5f7ece8084c15f548c39cafc8c52a2752bb1cedfcd351",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-frq-01-r1.json",
                    "manifestSha256": "3b041d9bf27ef119118b0bfff09830c342e7104eb4b6ca0b669df18c6ba120a9",
                    "nativeExportSha256": "afb1bb278a4d3ddf999e237ee467e8e4e554bf55944e5f11ef18853bcd853670",
                    "payloadSha256": "602b3065c5b4c756a415bdb9b7ef200856cdb791a902961188dcb3dd508016fe",
                    "sourceNativeExportSha256": "afb1bb278a4d3ddf999e237ee467e8e4e554bf55944e5f11ef18853bcd853670",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "05623df8e674c4555cc1cda080c47c83969d8e6c1393be77c8b03b8f738aad2b"
                  },
                  "revision": 1,
                  "sourceSha256": "8653139a9fb4dd89b763a20f8e93c0881358a7fe486312be20c972d5f9b31b42",
                  "worksheetId": "ms-g7-frq-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "6cdddaac6d8c472580f2be5b4bdd0323",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t26-b-e-ms-20261115-frq-01-r1",
                  "nativeExportSha256": "621b26a78b958b750610494d56ca1f5d782392705b0868c32b1d53933c7ea3d4",
                  "pdfSha256": "5f411b0cb2ceaa8ddab056a3ce12ed20afa6fa4b152261372892a0d31601f351",
                  "ramzi": {
                    "canonicalSourceSha256": "aedf915e1cb21214dfa344e2b0852ed0b34f718c933b3e65e81ef655e3568f17",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "b337e9c12b0622a135b5f7ece8084c15f548c39cafc8c52a2752bb1cedfcd351",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-frq-01-r1.json",
                    "manifestSha256": "013eab3892fde479d8e0009d19b778d9b659d3d592e5cb47fd401a5e5615c2be",
                    "nativeExportSha256": "621b26a78b958b750610494d56ca1f5d782392705b0868c32b1d53933c7ea3d4",
                    "payloadSha256": "602b3065c5b4c756a415bdb9b7ef200856cdb791a902961188dcb3dd508016fe",
                    "sourceNativeExportSha256": "621b26a78b958b750610494d56ca1f5d782392705b0868c32b1d53933c7ea3d4",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "05623df8e674c4555cc1cda080c47c83969d8e6c1393be77c8b03b8f738aad2b"
                  },
                  "revision": 1,
                  "sourceSha256": "aedf915e1cb21214dfa344e2b0852ed0b34f718c933b3e65e81ef655e3568f17",
                  "worksheetId": "ms-g7-frq-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "659db2eb8dab43aaae976e9a669d503b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t26-c-e-ms-20261115-frq-01-r1",
                  "nativeExportSha256": "6e7003641486b86681c439548dd210088aea37584c87f57e57fc9005d90e5963",
                  "pdfSha256": "6ab22a1ee2a572ca44ac2c827ae2339b431b716ee4e534d1fff22ec78bc616f9",
                  "ramzi": {
                    "canonicalSourceSha256": "fe63feb522179d4b969781fce9c807407e70eeb494c330dc3ba8674cf5c7e40d",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "b337e9c12b0622a135b5f7ece8084c15f548c39cafc8c52a2752bb1cedfcd351",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-frq-01-r1.json",
                    "manifestSha256": "45ca9de77385982a5384ac2d9d135acbe229dea714f80cc83db5b5e89f5e7a6f",
                    "nativeExportSha256": "6e7003641486b86681c439548dd210088aea37584c87f57e57fc9005d90e5963",
                    "payloadSha256": "602b3065c5b4c756a415bdb9b7ef200856cdb791a902961188dcb3dd508016fe",
                    "sourceNativeExportSha256": "6e7003641486b86681c439548dd210088aea37584c87f57e57fc9005d90e5963",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "05623df8e674c4555cc1cda080c47c83969d8e6c1393be77c8b03b8f738aad2b"
                  },
                  "revision": 1,
                  "sourceSha256": "fe63feb522179d4b969781fce9c807407e70eeb494c330dc3ba8674cf5c7e40d",
                  "worksheetId": "ms-g7-frq-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T88",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "941793a9b6614849bd5b7465c894ba87",
                  "pb": "6cdddaac6d8c472580f2be5b4bdd0323",
                  "pc": "659db2eb8dab43aaae976e9a669d503b"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-dgm-01-r1",
              "label": "דיאגרמות סטטיסטיות: עמודות ועיגול, שכיחות יחסית והערכת הסתברות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "67785355a263444f831fbce6431ef939",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t26-a-e-ms-20261118-dgm-01-r1",
                  "nativeExportSha256": "6782b76746e7aa38a93ee0e9b3325d5c0efb53743eb00965d66b54c8e28dfb83",
                  "pdfSha256": "6514cd9fab787eedc665616e70b6cfd3df0703e3d21baadbe6252ec673722d88",
                  "revision": 1,
                  "sourceSha256": "ee237869e72b9c52138477f404e9f8a3b453e7eb28ad79c43faac293b0f111ee",
                  "worksheetId": "ms-g7-dgm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "3751febc9e2e43dba6bbab3e65631fbe",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t26-b-e-ms-20261118-dgm-01-r1",
                  "nativeExportSha256": "3fd327422612146b358f28b85840064c4628b8716e8e4d51cbb20884fc2ff813",
                  "pdfSha256": "f96d72f89c9a72886a76430fc75954993ec75f0208af7191c47456b1bfea4b1e",
                  "revision": 1,
                  "sourceSha256": "5f848402cbabcf6491bd125ce6e139f498f86743a81011ff8d9465b2b840a22b",
                  "worksheetId": "ms-g7-dgm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "78cb8aac50f0479db087f298f6ba59bf",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t26-c-e-ms-20261118-dgm-01-r1",
                  "nativeExportSha256": "a85752132aff2c4dcf10c482c1d56dde3a73b4d0f1fcc7736b6a8f2d5167de8a",
                  "pdfSha256": "08a529b6ca6502881f0cacac16269f336b633f35ce931d1b9130edc407e7d32f",
                  "revision": 1,
                  "sourceSha256": "7e97ade3c765ddca431af745bdf5eafc58e047f687b254a7fc8dff0fbee613eb",
                  "worksheetId": "ms-g7-dgm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T102",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "67785355a263444f831fbce6431ef939",
                  "pb": "3751febc9e2e43dba6bbab3e65631fbe",
                  "pc": "78cb8aac50f0479db087f298f6ba59bf"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 27,
          "title": "שכיחות יחסית חלק 2 — ניסויים ויציבות",
          "description": "ניסויים חוזרים, התייצבות השכיחות היחסית והקשר להסתברות.",
          "group": "m02",
          "icon": "flask",
          "noamTopicId": "G7-T27",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T27",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-prb-01-r1",
              "label": "הערכת הסתברות לפי תוצאות ניסוי — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "763682ee83fd45fb97d463ad89dfebcc",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t27-a-e-ms-20261115-prb-01-r1",
                  "nativeExportSha256": "9c164afc180f47b265e644c383a4503f3ddb89ac2338b9e66f82283d7bb61cdc",
                  "pdfSha256": "a5eeb6949ee106af666afa0b3a38ae781455acdbc931fe10b8e309369e38727e",
                  "ramzi": {
                    "canonicalSourceSha256": "a3d20e3006da9f5df2660e2346ec45aabfcb451037dccfe2a86e123e295481f1",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "c6c85323715db125a2a6d804913bcdf01d70924ed66d5d6309c61e2e13d5b2c1",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-prb-01-r1.json",
                    "manifestSha256": "ba2554fd6ee92dac026cfac4d8780aa83432dfc6156f1df368a69eca29ccc289",
                    "nativeExportSha256": "9c164afc180f47b265e644c383a4503f3ddb89ac2338b9e66f82283d7bb61cdc",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "9c164afc180f47b265e644c383a4503f3ddb89ac2338b9e66f82283d7bb61cdc",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "c835328e0771262f0e5dd79ad9f14619230e60779dd34a49cf094522a4fc2039"
                  },
                  "revision": 1,
                  "sourceSha256": "a3d20e3006da9f5df2660e2346ec45aabfcb451037dccfe2a86e123e295481f1",
                  "worksheetId": "ms-g7-prb-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "152537d8312b4902a23b53d68e21004a",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t27-b-e-ms-20261115-prb-01-r1",
                  "nativeExportSha256": "0f3d40ed08464271a76d7fd6744a8973a02dc5cb3ec4c785aca24df4d6df30e1",
                  "pdfSha256": "8ea7f49ad6cf7ce51aad054ce8acff014407140648e298e89065d7a3cdbdc4af",
                  "ramzi": {
                    "canonicalSourceSha256": "5ea596f6f46de1312cc0fc2a719b60a04c08dd6db61a27d5e519070f8007be7b",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "c6c85323715db125a2a6d804913bcdf01d70924ed66d5d6309c61e2e13d5b2c1",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-prb-01-r1.json",
                    "manifestSha256": "3e695b96c1338a4f93eed6299ec53800dcc6b14cee9a2a5864f4a686905a4cac",
                    "nativeExportSha256": "0f3d40ed08464271a76d7fd6744a8973a02dc5cb3ec4c785aca24df4d6df30e1",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "0f3d40ed08464271a76d7fd6744a8973a02dc5cb3ec4c785aca24df4d6df30e1",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "c835328e0771262f0e5dd79ad9f14619230e60779dd34a49cf094522a4fc2039"
                  },
                  "revision": 1,
                  "sourceSha256": "5ea596f6f46de1312cc0fc2a719b60a04c08dd6db61a27d5e519070f8007be7b",
                  "worksheetId": "ms-g7-prb-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3fce9fe16ea24b419abc6e25b987e066",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t27-c-e-ms-20261115-prb-01-r1",
                  "nativeExportSha256": "40b9712a3c17a8cc5c16f42a33463ed58e66006a737cf417bd85191158119bfd",
                  "pdfSha256": "b5830939b847a0a0e70aa599d8764f4305823d3285654c144bf6e5339da6f901",
                  "ramzi": {
                    "canonicalSourceSha256": "2e48787d03c4d9b64138623a303c6e86eb37734b975d5d08271159953b126522",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "c6c85323715db125a2a6d804913bcdf01d70924ed66d5d6309c61e2e13d5b2c1",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-prb-01-r1.json",
                    "manifestSha256": "2bd1ecffb46b4c793092339b8d963a1348581bcebefdedf71c546e36275805cd",
                    "nativeExportSha256": "40b9712a3c17a8cc5c16f42a33463ed58e66006a737cf417bd85191158119bfd",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "40b9712a3c17a8cc5c16f42a33463ed58e66006a737cf417bd85191158119bfd",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "c835328e0771262f0e5dd79ad9f14619230e60779dd34a49cf094522a4fc2039"
                  },
                  "revision": 1,
                  "sourceSha256": "2e48787d03c4d9b64138623a303c6e86eb37734b975d5d08271159953b126522",
                  "worksheetId": "ms-g7-prb-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T89",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "763682ee83fd45fb97d463ad89dfebcc",
                  "pb": "152537d8312b4902a23b53d68e21004a",
                  "pc": "3fce9fe16ea24b419abc6e25b987e066"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 28,
          "title": "הסתברות — היכרות",
          "description": "מרחב התוצאות, מאורע ודאי ובלתי אפשרי, חישוב הסתברות בסיסית והוגנות.",
          "group": "m02",
          "icon": "dice",
          "noamTopicId": "G7-T28",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T28",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261121-pri-01-r1",
              "label": "הסתברות — היכרות דרך שכיחות יחסית · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "1b11ff7dc82e4b05a85ea3a5dce99af5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t28-a-e-ms-20261121-pri-01-r1",
                  "nativeExportSha256": "495becdf44b5661ece271954eb8985dd25478552e09688dde8404bf3fe7140e7",
                  "pdfSha256": "3ac4f72dde9939d58484ce6e61900282452223c34af7ea105c9053191cf8fa61",
                  "revision": 1,
                  "sourceSha256": "6a2070b8640ad3392e50acf596a6fea818d979d06bdbca9622ddff4065b15826",
                  "worksheetId": "ms-g7-pri-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b3be66e753874bdfa561d965dc62b63e",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t28-b-e-ms-20261121-pri-01-r1",
                  "nativeExportSha256": "4658cb2d481d9e4debb09e2aabed12144d716afcb0b8c39284c03f553370938a",
                  "pdfSha256": "5f6df3c4e08a83724e5546a1d0a93800d3715b7820d04866b49fe9365ca10dd8",
                  "revision": 1,
                  "sourceSha256": "61125cd1d9aa00f525806888e58eafad5171807f0cbc2bc18b5f6f99280d0678",
                  "worksheetId": "ms-g7-pri-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "ae3bc69e774149e7befd969c4949b4a8",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t28-c-e-ms-20261121-pri-01-r1",
                  "nativeExportSha256": "2d916533ce5a8c5b3deed94998eb99da2e644c5344d158f6dced78a8c61b429f",
                  "pdfSha256": "7defaded91f4295411f066acf415d45bb6dc594b9fe027af0c1bfb5f81248db9",
                  "revision": 1,
                  "sourceSha256": "a548382ee96db838f742fd227fab6bca50d9c79024cd85a76b4ebe0d1e77ad92",
                  "worksheetId": "ms-g7-pri-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T137",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "1b11ff7dc82e4b05a85ea3a5dce99af5",
                  "pb": "b3be66e753874bdfa561d965dc62b63e",
                  "pc": "ae3bc69e774149e7befd969c4949b4a8"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 30,
          "title": "שוויון ביטויים חלק 2 — גורם משותף ומינוס לפני סוגריים",
          "description": "הוצאת גורם משותף, פתיחת סוגריים אחרי מינוס ופישוט ביטויים מורכבים.",
          "group": "m02",
          "icon": "factor",
          "noamTopicId": "G7-T30",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T30",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-cfm-01-r1",
              "label": "שוויון ביטויים — הוצאת גורם משותף ומינוס לפני סוגריים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "9023d70c7ee24eb185454683d723c60b",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t30-a-e-ms-20261122-g7-cfm-01-r1",
                  "nativeExportSha256": "e9d6c5d075b60eb875b3dc50923103be20af0688a83614cb6f82e070ff3590f1",
                  "pdfSha256": "abf63723523440426382b188ac53fced7d930966f9ad33900d39e843bcaf60c2",
                  "revision": 1,
                  "sourceSha256": "621835bb0eeefe365804521d1c1a71e48f6a92da8fc026a0d95f20b18930aa40",
                  "worksheetId": "ms-g7-cfm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "58f6082fb2734aa2998fa899e3c02023",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t30-b-e-ms-20261122-g7-cfm-01-r1",
                  "nativeExportSha256": "e6fe6ce141646255b22cea96bcfef6c047f012e07798d52f4a6f6c1e28b96824",
                  "pdfSha256": "9666b1495588db09200664a9781911bdd025069aa2682f78fd4a0b020dd44bd7",
                  "revision": 1,
                  "sourceSha256": "bac57a366411f0adbf0919a923f8ce3f814bef8119023dcb6fd52f93d00f6a05",
                  "worksheetId": "ms-g7-cfm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "5ae9b8d9161444b1b17df22793c172ab",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t30-c-e-ms-20261122-g7-cfm-01-r1",
                  "nativeExportSha256": "2987cb4e99403ae1676562b6437b470a26b59d78b7e0e5b30783a66421ba8f45",
                  "pdfSha256": "b525735f954cea92eff38849dd146c56662a91f64c0f35471e218228c9c12fcb",
                  "revision": 1,
                  "sourceSha256": "17929e874543697e30dc1cdc8ce4da7d746351d96e14248bd98f65ecd3bd0d86",
                  "worksheetId": "ms-g7-cfm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T124",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "9023d70c7ee24eb185454683d723c60b",
                  "pb": "58f6082fb2734aa2998fa899e3c02023",
                  "pc": "5ae9b8d9161444b1b17df22793c172ab"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 33,
          "title": "משוואות ופתרונן חלק 1 — מבוא",
          "description": "משמעות הפתרון, כללי שקילות, העברת אגפים ובדיקת הפתרון.",
          "group": "m03",
          "icon": "scale",
          "noamTopicId": "G7-T33",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T33",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-eqi-01-r1",
              "label": "מבוא למשוואות — פתרון, שקילות ובדיקת הצבה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "4cdce92963e040d98fe85a0ebe87b2ef",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t33-a-e-ms-20261122-g7-eqi-01-r1",
                  "nativeExportSha256": "81e3c44aa5abc16fde78cff4f7e2943bf544a3e0996af85d3a8ccf70bcdbeaab",
                  "pdfSha256": "9a947b08e1f6f65ae7fe049f0339034598a65bbfff60363613e51f57c7898d11",
                  "revision": 1,
                  "sourceSha256": "77a894ddc45fe9edb3dc93dc749852638d2b0151a0c31f520c3b045212adf11b",
                  "worksheetId": "ms-g7-eqi-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "130c6070d63842e0ab3337ff186583bc",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t33-b-e-ms-20261122-g7-eqi-01-r1",
                  "nativeExportSha256": "c7bad1551eb8b0c61a3c52abe55c1eeff230c315e6a7fb5f8d378e6dffac6ed7",
                  "pdfSha256": "35f85d23000e4a7840534a6cddde14c8a76f05583ec9a8da32cb27b12ae8cf0b",
                  "revision": 1,
                  "sourceSha256": "7ec3fcbe5d9ae3707ad9cbc7cd9c074f185bb5a9eb065b38207bf103b9928719",
                  "worksheetId": "ms-g7-eqi-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "a79ded4298264814b9a35c152af6a5fe",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t33-c-e-ms-20261122-g7-eqi-01-r1",
                  "nativeExportSha256": "347d8e9d8168e74f25189d82e607b2e8b45342a8fb8bfd3b2d42190614578906",
                  "pdfSha256": "7552294caf841e73e1deb7b999c4008a70bfb6375b145513c1ed798fbda28f13",
                  "revision": 1,
                  "sourceSha256": "f843322110e34b1de01b3c927968f79f29a09f5aa0b71d405a2891c587ac274e",
                  "worksheetId": "ms-g7-eqi-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T125",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "4cdce92963e040d98fe85a0ebe87b2ef",
                  "pb": "130c6070d63842e0ab3337ff186583bc",
                  "pc": "a79ded4298264814b9a35c152af6a5fe"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 32,
          "title": "מהו פתרון של משוואה",
          "description": "משמעות הפתרון, בדיקה בהצבה, זיהוי פתרון נכון ומשוואות אמת ושקר.",
          "group": "m03",
          "icon": "scale",
          "noamTopicId": "G7-T32",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T32",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-eqn-01-r1",
              "label": "משוואה וזיהוי פתרון בהצבה — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "d71017280a0a4961bbe47cdc90b28799",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t32-a-e-ms-20261115-eqn-01-r1",
                  "nativeExportSha256": "9f2036522d8094eba9253f9f8f2b1acec72a9f3af838a13b7eb798e55fd7e5d9",
                  "pdfSha256": "bfdfda38b18589bc667b8579e5b3a4d113db542f372b85fed557a141a5b67044",
                  "ramzi": {
                    "canonicalSourceSha256": "d9b5a10dae18f5b5a4b8bc6a87baa96a1915cf4ccd005e69937fd0b7ab8f6bb3",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "c0b9ae6542e6ee0c749e002314059ae6534cfaf75c4c7c6da90a19ba1564a8ef",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-eqn-01-r1.json",
                    "manifestSha256": "c659f64c0e03c0c03c871b641604cb970ac6106e71fc15d345615b0010891978",
                    "nativeExportSha256": "9f2036522d8094eba9253f9f8f2b1acec72a9f3af838a13b7eb798e55fd7e5d9",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "9f2036522d8094eba9253f9f8f2b1acec72a9f3af838a13b7eb798e55fd7e5d9",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "3eabd28f8af741cdff63ae3402bf46f9ec4d0bd2ef8d8b617488f219972f6d3d"
                  },
                  "revision": 1,
                  "sourceSha256": "d9b5a10dae18f5b5a4b8bc6a87baa96a1915cf4ccd005e69937fd0b7ab8f6bb3",
                  "worksheetId": "ms-g7-eqn-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "05f5738c957d49109e8941a6c107b6c1",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t32-b-e-ms-20261115-eqn-01-r1",
                  "nativeExportSha256": "bd6535e61bc0c3f973f637019b94264835203de3028adc0a0c9c7c4dbbf40bdf",
                  "pdfSha256": "d440dc8ffc40617b48a527c0170e263391217ef48f2a5cb305a0c846f53bae17",
                  "ramzi": {
                    "canonicalSourceSha256": "97beb77c9b0c54d71edb0bedf68a2d564820d8b384562325fb8b52ac50abbe53",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "c0b9ae6542e6ee0c749e002314059ae6534cfaf75c4c7c6da90a19ba1564a8ef",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-eqn-01-r1.json",
                    "manifestSha256": "d6eef61cc96e32a91db644b039a29bc9bcfcbcd5e9f01e6f8c08c79644ca3d70",
                    "nativeExportSha256": "bd6535e61bc0c3f973f637019b94264835203de3028adc0a0c9c7c4dbbf40bdf",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "bd6535e61bc0c3f973f637019b94264835203de3028adc0a0c9c7c4dbbf40bdf",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "3eabd28f8af741cdff63ae3402bf46f9ec4d0bd2ef8d8b617488f219972f6d3d"
                  },
                  "revision": 1,
                  "sourceSha256": "97beb77c9b0c54d71edb0bedf68a2d564820d8b384562325fb8b52ac50abbe53",
                  "worksheetId": "ms-g7-eqn-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "a6012afd8d2f4766a2b664163e468280",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t32-c-e-ms-20261115-eqn-01-r1",
                  "nativeExportSha256": "347d4e61a9571a1d9435ed6f4aae83b4f7dba944bae651313195722007846883",
                  "pdfSha256": "3e4abeaa3802bf806c592891cd499e23008ae6b92280aff2084dcbc5b05a9693",
                  "ramzi": {
                    "canonicalSourceSha256": "bb93e64392ae1779007e1cf9815f4459ea7427f0175c88c8313bba297c8c950a",
                    "hintCount": 54,
                    "itemCount": 18,
                    "learningScopeSha256": "c0b9ae6542e6ee0c749e002314059ae6534cfaf75c4c7c6da90a19ba1564a8ef",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-eqn-01-r1.json",
                    "manifestSha256": "64f5d09d7393c451d74899ae111e28d72da4a7e5905ccd61cecef23166e4d2a3",
                    "nativeExportSha256": "347d4e61a9571a1d9435ed6f4aae83b4f7dba944bae651313195722007846883",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "347d4e61a9571a1d9435ed6f4aae83b4f7dba944bae651313195722007846883",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "3eabd28f8af741cdff63ae3402bf46f9ec4d0bd2ef8d8b617488f219972f6d3d"
                  },
                  "revision": 1,
                  "sourceSha256": "bb93e64392ae1779007e1cf9815f4459ea7427f0175c88c8313bba297c8c950a",
                  "worksheetId": "ms-g7-eqn-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T90",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "d71017280a0a4961bbe47cdc90b28799",
                  "pb": "05f5738c957d49109e8941a6c107b6c1",
                  "pc": "a6012afd8d2f4766a2b664163e468280"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 34,
          "title": "משוואות חד־שלביות",
          "description": "פתרון משוואות בפעולה אחת — חיבור, חיסור, כפל וחילוק — ובדיקת הפתרון.",
          "group": "m03",
          "icon": "arrowbox",
          "noamTopicId": "G7-T34",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T34",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-ose-01-r1",
              "label": "משוואות חד־שלביות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "570765acebb64e0eb8a86f1ecef79b6d",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t34-a-e-ms-20261122-g7-ose-01-r1",
                  "nativeExportSha256": "951fa0c768be28ac28943399c39c2fcc30a1c7016a51c0710165cb02b0e7e473",
                  "pdfSha256": "471267af3fd4cc29f71f001f017a6684d38af4628276f23f79dc3d94e5350a25",
                  "revision": 1,
                  "sourceSha256": "7e1cbc9cad237683ac1be5ab5d010a6125858025de9ffffb43e4741d7be0e857",
                  "worksheetId": "ms-g7-ose-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "cbb3f7c98afc4598b449240712020ff0",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t34-b-e-ms-20261122-g7-ose-01-r1",
                  "nativeExportSha256": "31daab65a44cd0db967592a964435a45238d0d16c663dfce851955df01f0ad40",
                  "pdfSha256": "3ba3e2ce7622057a74eda68ae6fbf381c96752c3bcccdf63743c71d79120c7c4",
                  "revision": 1,
                  "sourceSha256": "c30b602b23b704625e7aa7e7dc34680458c46facf4f477f5489e5215c5767678",
                  "worksheetId": "ms-g7-ose-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "fa09b24abc2944298efe94e35ac612d6",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t34-c-e-ms-20261122-g7-ose-01-r1",
                  "nativeExportSha256": "be4bb083128652c750c1fe52af5b96d639de965fb6d4be6645b06d7174126462",
                  "pdfSha256": "527b418245556c1dda4fab612561a9027a4f9914a07e7c17c0ba90bf2a4934b3",
                  "revision": 1,
                  "sourceSha256": "eef5dce4f8dc07333140acefe224d5616b74899046f09ec5b8f53966a9b00efd",
                  "worksheetId": "ms-g7-ose-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T126",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "570765acebb64e0eb8a86f1ecef79b6d",
                  "pb": "cbb3f7c98afc4598b449240712020ff0",
                  "pc": "fa09b24abc2944298efe94e35ac612d6"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 35,
          "title": "משוואות דו־שלביות",
          "description": "פתרון בשני שלבים, סדר פעולות הפוך, בידוד הנעלם ובדיקת הפתרון.",
          "group": "m03",
          "icon": "steps",
          "noamTopicId": "G7-T35",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T35",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-tse-01-r1",
              "label": "משוואות דו־שלביות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "771321f5df4c4e5192a3d29af1b51211",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t35-a-e-ms-20261122-g7-tse-01-r1",
                  "nativeExportSha256": "7fcda9985bdd69bd9247c1f3694b7de631ea3ef2519b48bd8ab1e7b64eda3d8b",
                  "pdfSha256": "54c0f52e7b3f9ef0e8fddc3ea1ac9823ac2cb94d428164732d7adf4dabbc360e",
                  "revision": 2,
                  "sourceSha256": "d5b3134fc7075d42ca94c258921b84fd142659b1f726b826d8792c191a6308fb",
                  "worksheetId": "ms-g7-tse-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "fd35f3536091402fa865b230624c0f5f",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t35-b-e-ms-20261122-g7-tse-01-r1",
                  "nativeExportSha256": "f3cbb85c0dce228f153c93523532406061a64c922721dc0c39a85a808d06ba23",
                  "pdfSha256": "0e35bd513d161d6c1c99777b02a3a83d4c6a688fd47acc43242a5d210c9263b3",
                  "revision": 2,
                  "sourceSha256": "049b6f0ff9ec556a643f3b7714254ee454166e6c7a225823fe194689bd8ffb2c",
                  "worksheetId": "ms-g7-tse-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "46391b99cf7744468ac6e1214f292800",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t35-c-e-ms-20261122-g7-tse-01-r1",
                  "nativeExportSha256": "9c04a3b86b94dadabb7d4487775dc869968cdb3da54ec71bb3394a7921f8ab16",
                  "pdfSha256": "8f49982de0b8566f978189c3a8fda17f9f2d4474efd9877a7ffa60c1cbb4a433",
                  "revision": 2,
                  "sourceSha256": "bee177cb61bf57eb2e4f65bcf8b9d57d0430563832282a565d31edc1b803e410",
                  "worksheetId": "ms-g7-tse-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T127",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "771321f5df4c4e5192a3d29af1b51211",
                  "pb": "fd35f3536091402fa865b230624c0f5f",
                  "pc": "46391b99cf7744468ac6e1214f292800"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 36,
          "title": "מפשטים ואז פותרים",
          "description": "כינוס איברים דומים בכל אגף, פישוט המשוואה ומעבר מסודר לפתרון.",
          "group": "m03",
          "icon": "factor",
          "noamTopicId": "G7-T36",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T36",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-sst-01-r1",
              "label": "מפשטים ואז פותרים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "41c17d96e84146d09153d71971ca9448",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t36-a-e-ms-20261122-g7-sst-01-r1",
                  "nativeExportSha256": "0981d63a22673589fbbe4d56011d7a9f620f6575a9a6512a92bdc98aad161bd0",
                  "pdfSha256": "7879b438943c4c59eaa77434e115dabc16ae93686afec09f805f8d235c4a35c9",
                  "revision": 1,
                  "sourceSha256": "c115063ce72d3c15680559f2c7cc776d46e1a6a77cb294dec9dec5b6fee4eeac",
                  "worksheetId": "ms-g7-sst-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "d986f7da54984d0fb858aec335327391",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t36-b-e-ms-20261122-g7-sst-01-r1",
                  "nativeExportSha256": "4f5e5cb61e6c68d99f010dea68bd5220c33b2cf725cd992c36972c8a634fce2e",
                  "pdfSha256": "93ba2c2334148e9ebf93186137933375178932faab8ad30cf308d7aae99d00e9",
                  "revision": 1,
                  "sourceSha256": "5579ff8fb94e547b101c21d65a7be8914e65ed950df57367aed599f4240941ef",
                  "worksheetId": "ms-g7-sst-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2f248aeb7b2847c4840a71d0c4d0f3fa",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t36-c-e-ms-20261122-g7-sst-01-r1",
                  "nativeExportSha256": "a9b8badc7c7fac91d05eedcf8e02610403c765decc9eb68a480180ceff52f2fc",
                  "pdfSha256": "df0702f01fac5c0cc77b2c14fc66193df05b87130089c272f5e86883b320f8be",
                  "revision": 1,
                  "sourceSha256": "09135ea8aea187d5054d23c01fd8508f946e7a330511fb303a564a00895d120e",
                  "worksheetId": "ms-g7-sst-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T128",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "41c17d96e84146d09153d71971ca9448",
                  "pb": "d986f7da54984d0fb858aec335327391",
                  "pc": "2f248aeb7b2847c4840a71d0c4d0f3fa"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 37,
          "title": "משוואות ופתרונן חלק 2 — סוגריים ושקילות",
          "description": "משוואות עם סוגריים, נעלם בשני האגפים, אין פתרון ואינסוף פתרונות.",
          "group": "m03",
          "icon": "braces",
          "noamTopicId": "G7-T37",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T37",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-eqn-02-r1",
              "label": "פתרון משוואות באמצעות פעולות שקולות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "df64c68547334bebabe877f8865ffb46",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t37-a-e-ms-20261117-eqn-02-r1",
                  "nativeExportSha256": "8d77e038013c772790b96141b88cf49eaa95504a0490a3d09104ad2d6ea66709",
                  "pdfSha256": "3cbd9d5ca954af38c55308758544e826de7fe74d1924438105a2846dec532ad1",
                  "revision": 1,
                  "sourceSha256": "ee4939e2c9b97bd9c1d12747c8d52030bbf3241fd096592bb08f319954ebb593",
                  "worksheetId": "ms-g7-eqn-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "e3dd565c64454e6da1c007521f13e593",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t37-b-e-ms-20261117-eqn-02-r1",
                  "nativeExportSha256": "d48d72c30df562cb9030a07cc1c8c3fd01b17da3f7f274c40e2c1cb7296743b6",
                  "pdfSha256": "d701c635ea8d028d95a5f95f01e8a6f801291ee46d69175402a89d659d7a2606",
                  "revision": 1,
                  "sourceSha256": "4e5faa9e7cbcb3f478158a2ffebca1e07d8e6b756fb4ba771c36d48d00e0640f",
                  "worksheetId": "ms-g7-eqn-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "b21c3a81a1de4ea68b1e3881aa84dd5e",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t37-c-e-ms-20261117-eqn-02-r1",
                  "nativeExportSha256": "2494aa55fffb056ee367f1656dd75b65a54016a3613f23cb5c768ac7e39203f4",
                  "pdfSha256": "51d9ad41fa03f3892f76cde9250a6140563a0d383745757367d1e72f087ba0eb",
                  "revision": 1,
                  "sourceSha256": "2ee265da096e1d5a069b39426f24539fa19e2cfc6d102e1fbe92cb8061c75024",
                  "worksheetId": "ms-g7-eqn-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T94",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "df64c68547334bebabe877f8865ffb46",
                  "pb": "e3dd565c64454e6da1c007521f13e593",
                  "pc": "b21c3a81a1de4ea68b1e3881aa84dd5e"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-eqn-03-r1",
              "label": "משוואות ממעלה ראשונה: פתרון יחיד, אין פתרון ואינסוף פתרונות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "d630be1df47b4d4b81497adbef4c6cda",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t37-a-e-ms-20261118-eqn-03-r1",
                  "nativeExportSha256": "7964fa4c9c8a7606bed463096d071c6834585dc4f0af42bf2e31fed6c11338ee",
                  "pdfSha256": "bf981b1bfd51b55ad5f1f08fbb5534709276671c3fc0a4babd61b58d5d4a051a",
                  "revision": 1,
                  "sourceSha256": "7bff33a54d709b622b796b50344e6b1ef7414d3f9f1fe2d807178a20fd55d141",
                  "worksheetId": "ms-g7-eqn-03-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "1bfef61820814ba7ac7e984d5510132f",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t37-b-e-ms-20261118-eqn-03-r1",
                  "nativeExportSha256": "2966bb26a7938d8922a0c13cacf4547381ecd6b3736c384b4d7ebd6f8e7383f0",
                  "pdfSha256": "0fb30db4d0836c220291b03f1b5f156b5888656e8707d4c1f621ac5536c548db",
                  "revision": 1,
                  "sourceSha256": "a2f2995931a653a46b7e303c73e93084cd2d7ba2fac428c6831795f7daf6e9d0",
                  "worksheetId": "ms-g7-eqn-03-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "97f73bee4aae4d8d867bfe77d09fd568",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t37-c-e-ms-20261118-eqn-03-r1",
                  "nativeExportSha256": "dfdb48ae063730d9a292405482c65dd6e5a095778dba7ae23fbb0f262bbf8fc7",
                  "pdfSha256": "e5255dd88122401f1878bf4398bf7970dda783d82e7d2d304790a44bc1291bbc",
                  "revision": 1,
                  "sourceSha256": "a405dc80f35f931d155773d6d3e777d987d3d72762e3df0e558571abe9dfeda1",
                  "worksheetId": "ms-g7-eqn-03-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T106",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "d630be1df47b4d4b81497adbef4c6cda",
                  "pb": "1bfef61820814ba7ac7e984d5510132f",
                  "pc": "97f73bee4aae4d8d867bfe77d09fd568"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 38,
          "title": "סוגריים וחוק הפילוג",
          "description": "פתיחת סוגריים בחוק הפילוג, מינוס לפני סוגריים ופתרון משוואות מלאות.",
          "group": "m03",
          "icon": "branch",
          "noamTopicId": "G7-T38",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T38",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-eqp-01-r1",
              "label": "סוגריים וחוק הפילוג · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b730cf86cb794cababa1bfac50f42839",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t38-a-e-ms-20261122-g7-eqp-01-r1",
                  "nativeExportSha256": "847fdbc1edd53fb6383f6175b3f6053f38e9ce6a97229b2f2bf6f884768898d3",
                  "pdfSha256": "0e6f79b85d519d4cd85a1f947059711d76d13219244a4a08a1061d08bf49a8c7",
                  "revision": 1,
                  "sourceSha256": "656730f0d2b74e4ee2e12c962cafe91267dda9279815d3ccbc1de551042e2050",
                  "worksheetId": "ms-g7-eqp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "3884b7c5c78c4808b89f42de8537ac87",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t38-b-e-ms-20261122-g7-eqp-01-r1",
                  "nativeExportSha256": "159071a53eb270063df9f8d2589c787dfece21cb8d933b18e2d28c282ac7bcb8",
                  "pdfSha256": "f897c86ea3487e912fbc63213b0ce20f1b32d3ddef86e0c6da04d8cf56733a1b",
                  "revision": 1,
                  "sourceSha256": "6419454f98c10a911befe217cc868a913c8808530cd86f55b487d7df72fcefda",
                  "worksheetId": "ms-g7-eqp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "eed9302cd60e430497fc00634ebc65e6",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t38-c-e-ms-20261122-g7-eqp-01-r1",
                  "nativeExportSha256": "fec4aed9a55d273ee94bc2254a455901751054dcef7893cb6ceb62514381d754",
                  "pdfSha256": "36c75cd6ad0eb5953e38117d3df938c0ccbb3a55c6b785031d87aab14855071a",
                  "revision": 1,
                  "sourceSha256": "1340a8e66b2a464673ea738ed01bd9442f597b9ae47ed5f207daa5a80c7449e2",
                  "worksheetId": "ms-g7-eqp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T129",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b730cf86cb794cababa1bfac50f42839",
                  "pb": "3884b7c5c78c4808b89f42de8537ac87",
                  "pc": "eed9302cd60e430497fc00634ebc65e6"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 39,
          "title": "הנעלם בשני האגפים",
          "description": "העברת נעלמים ומספרים בין אגפים, כינוס ופתרון, כולל מקרים מיוחדים.",
          "group": "m03",
          "icon": "range",
          "noamTopicId": "G7-T39",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T39",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-ubs-01-r1",
              "label": "הנעלם בשני האגפים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "25d5dffa817d4d65800f80ac210beef8",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t39-a-e-ms-20261122-g7-ubs-01-r1",
                  "nativeExportSha256": "b83b106d1efeedd9eb8b6661ccda7f31cfe594e1a1c03d6f0cd7adfe4ffa89b6",
                  "pdfSha256": "295c7081cf1377c9754d48229558561de40abf3c705964b4b67cdfb89bc82232",
                  "revision": 1,
                  "sourceSha256": "c8614e64522093afb2790b791492503dad57a6865983f70477da7ff7b0ea9eb8",
                  "worksheetId": "ms-g7-ubs-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "db5f813aca1647448b57fcc084006ff5",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t39-b-e-ms-20261122-g7-ubs-01-r1",
                  "nativeExportSha256": "0f6733b3f8c0b4450b5cfd28baae387291b083234e6777f47e868796dbd5b6d9",
                  "pdfSha256": "03f27f056fbe551be26071c43754eb5a643507762bd93803273ef38032419e35",
                  "revision": 1,
                  "sourceSha256": "2eac9aff9f3b21811ae873afe4c74f7e85d189d6a1c24eb6b723b43806fe4ea5",
                  "worksheetId": "ms-g7-ubs-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "ea8d2a9e354c46cc870ce3a21a05d35f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t39-c-e-ms-20261122-g7-ubs-01-r1",
                  "nativeExportSha256": "d05eb120784695da8ed394e6b99e21138d0a317708fa50b6528ed68e49eca422",
                  "pdfSha256": "ad2f91baf1ebbe5db9313a85846c0687cd64194cb2b1599d2e11e3b308a94c7a",
                  "revision": 1,
                  "sourceSha256": "ed76dfba727bf63e26fb6afb6c870179ccd8e919a731c34007ad59d01709e6a4",
                  "worksheetId": "ms-g7-ubs-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T130",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "25d5dffa817d4d65800f80ac210beef8",
                  "pb": "db5f813aca1647448b57fcc084006ff5",
                  "pc": "ea8d2a9e354c46cc870ce3a21a05d35f"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 40,
          "title": "שלושה ייצוגים לפתרון משוואה",
          "description": "פתרון משוואה בשלושה ייצוגים — מודל, טבלה ופעולות אלגבריות — והמעבר ביניהם.",
          "group": "m03",
          "icon": "cycle",
          "noamTopicId": "G7-T40",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T40",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-tre-01-r1",
              "label": "שלושה ייצוגים לפתרון משוואה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "2b3c22d0d0414105a4a7615621d948ee",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t40-a-e-ms-20261122-g7-tre-01-r1",
                  "nativeExportSha256": "88029fe90b70477e0a61b99fb31ccf8a44ec2175eb5cff937be72a5ca3364fd8",
                  "pdfSha256": "f87e446234827f3f3e4860376c902f838fcf83dae60d48935d964fb27dc34409",
                  "revision": 1,
                  "sourceSha256": "cc543836bdaecb68cd04635b8e38bdca6efa0e63f1b308e9a926d5ee84753c78",
                  "worksheetId": "ms-g7-tre-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "98f98356dd684869aa6f2400ee79fbca",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t40-b-e-ms-20261122-g7-tre-01-r1",
                  "nativeExportSha256": "4fd611c79459f93732ac2b2671b8611eda48d5867677325feebde6c398faac40",
                  "pdfSha256": "d7b42c31a78f60182ef9ce9a835e25af70cb49f50a2b4568f20d8afa37380b11",
                  "revision": 1,
                  "sourceSha256": "89405cdb535891a278cdb6051cb639bd03a2c49760cc539d1e062c551c8176fb",
                  "worksheetId": "ms-g7-tre-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "346c5508664f45f1a35ad1c5098277f0",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t40-c-e-ms-20261122-g7-tre-01-r1",
                  "nativeExportSha256": "ab8d4513ba75fa55fd2794a73e7e44237f17e2f6f4c500a0103faa598765f49c",
                  "pdfSha256": "77ddd5356812a583d12747e15b0bbf66e3d0ed9b1df97b12c0ed65f5695e123a",
                  "revision": 1,
                  "sourceSha256": "a29c6a7eeb324f3a048f35e8e57090995db097f932c382d50a9c682372bd4724",
                  "worksheetId": "ms-g7-tre-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T131",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "2b3c22d0d0414105a4a7615621d948ee",
                  "pb": "98f98356dd684869aa6f2400ee79fbca",
                  "pc": "346c5508664f45f1a35ad1c5098277f0"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 42,
          "title": "פיתגורס חלק 1 — היכרות וחישוב",
          "description": "משפט פיתגורס, ניצבים ויתר, חישוב צלע חסרה ובדיקה אם המשולש ישר־זווית.",
          "group": "m03",
          "icon": "pythag",
          "noamTopicId": "G7-T42",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T42",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-pyt-01-r1",
              "label": "משפט פיתגורס — חישוב אורך צלע · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "0d20f5866d2a433fb37341a21b818dfa",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t42-a-e-ms-20261115-pyt-01-r1",
                  "nativeExportSha256": "eaad33527fd4cdcc9916c94f7f3a0fc86c472683fc00ec07c93a1819edce7062",
                  "pdfSha256": "b699e940e7bfeca1d53e1e69d8f7d402464a936aa02a94b93d897a09b62335b6",
                  "revision": 1,
                  "sourceSha256": "54c2aa4f925cc149b739427620bdac3510d490d138ec05d24a658af0c6847580",
                  "worksheetId": "ms-g7-pyt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "d77649a4b3654347a2fc3bb37cf85556",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t42-b-e-ms-20261115-pyt-01-r1",
                  "nativeExportSha256": "4d4cc8f02fa0ab339e1b525068e1fd031d02ac34a22df12e27cfec7f02b381b7",
                  "pdfSha256": "48a76ee4d76505acbf237967e1a31ff425e4e1df6f49453b7a235366834d021c",
                  "revision": 1,
                  "sourceSha256": "c378f72c9314d0a97a48a55b087b2068aa5a190e176acc9b345c1b1317b8ae3b",
                  "worksheetId": "ms-g7-pyt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "397806a630a74d6bb1a02b6be40f0328",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t42-c-e-ms-20261115-pyt-01-r1",
                  "nativeExportSha256": "7a421672b1bd2462877ca9f5a5cfcbb1c79d08be5c11fa4c20620512b97968b2",
                  "pdfSha256": "0e4e469181b0b2b6ddb0a0553c301080d30417b9518671915436ea40d493ce9f",
                  "revision": 1,
                  "sourceSha256": "ac3ea9d0ace1a3fe0b4f7de23f7d7ee53734666020f752e0443e2ce0234e0ad0",
                  "worksheetId": "ms-g7-pyt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T59",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "0d20f5866d2a433fb37341a21b818dfa",
                  "pb": "d77649a4b3654347a2fc3bb37cf85556",
                  "pc": "397806a630a74d6bb1a02b6be40f0328"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-pga-01-r1",
              "label": "משפט פיתגורס בחישובי שטח והיקף · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "478bfe4418f842b5a78fc12886038b2b",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t42-a-e-ms-20261118-pga-01-r1",
                  "nativeExportSha256": "57ca43380347562a4e182ecf7836fae663fcbb8dc5dbe44977214a91ee31d8cc",
                  "pdfSha256": "390bb0d0de9565db6836dacbf6d9b994f2d6bdef35963f4b418a6e1558ff97fc",
                  "revision": 1,
                  "sourceSha256": "373bd06a0e34d87ddbf4c44715612a3cc0f70e7b513ffebcea7be5e1cae0e725",
                  "worksheetId": "ms-g7-pga-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a12dafcf047a439a9d26d3cc6ed61c0e",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t42-b-e-ms-20261118-pga-01-r1",
                  "nativeExportSha256": "ffed03528deab9bee88032d426dcfda94b9a6f787b6008f0dd8b347e4322f618",
                  "pdfSha256": "61b84afe8c84335ea660848fbe395699f856d400548f225e7c599caa8359c2ac",
                  "revision": 1,
                  "sourceSha256": "fff8a7d55c18164461e9f4d9855226c404487d3af8e458e587704a2db0486252",
                  "worksheetId": "ms-g7-pga-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2d74cb6dda6e4b5280f822ec332eac10",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t42-c-e-ms-20261118-pga-01-r1",
                  "nativeExportSha256": "96bdf9ee5b488555b158ffe12b41086ef37b8f70ee9a9d365401401a23e9f980",
                  "pdfSha256": "a3b8adda0fb407ad9f5cc913b127b2deeb1dc17c2ac14fb061cc5eff3c38b586",
                  "revision": 1,
                  "sourceSha256": "d072671dc28c0a126a43242db83ff17998db6682a02bb39ef09cff8f8b6df018",
                  "worksheetId": "ms-g7-pga-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T101",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "478bfe4418f842b5a78fc12886038b2b",
                  "pb": "a12dafcf047a439a9d26d3cc6ed61c0e",
                  "pc": "2d74cb6dda6e4b5280f822ec332eac10"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 43,
          "title": "פיתגורס חלק 2 — שימושים",
          "description": "שימוש בפיתגורס במלבן, בטרפז, בגובה משולש ובבעיות מהחיים.",
          "group": "m03",
          "icon": "pythag",
          "noamTopicId": "G7-T43",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T43",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-pya-01-r1",
              "label": "יישומים של משפט פיתגורס — תרגול במצבים גיאומטריים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "89f5a3a8f0304a81a7d090eb3ef7a559",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t43-a-e-ms-20261115-pya-01-r1",
                  "nativeExportSha256": "92edb444be1edef55e3151e31032343abd202719891dfe5fc7f5d8b9c3bfa2ef",
                  "pdfSha256": "ec17f1074c2fc0fdba6593ae954284c30e8ffaab7e54f55109c0141f91cb9032",
                  "revision": 1,
                  "sourceSha256": "a31e39f7ac7a9fe32d2181dd7d0ff2d7d8302a6150e063254e5a1a2810bcebb7",
                  "worksheetId": "ms-g7-pya-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b07ff81e9bb54bcbb52a6b8a3dc3711b",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t43-b-e-ms-20261115-pya-01-r1",
                  "nativeExportSha256": "fc7e05bcae75384b601be6b9bd88aff0725127b538cd0bd3768776d912ad6292",
                  "pdfSha256": "5b72d7e76148b8f3f30bebf0fea330f69747b068198a4e3eafbdcead28aa0dd7",
                  "revision": 1,
                  "sourceSha256": "1ad7aa9058ffe0fddaec93ab00d0a4bda3430ab874e0a261dabe71c98a348a1f",
                  "worksheetId": "ms-g7-pya-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2c6df4fe8f3c4e348ce031524b277cfa",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t43-c-e-ms-20261115-pya-01-r1",
                  "nativeExportSha256": "65c59de08037ada5a14551b0349af47f7046ae8c3de3422c202dea920b547f94",
                  "pdfSha256": "33d1176ffcdb04bf2d4dfe5e4a6b3627f46ab6e35374608a02adbbc386f41978",
                  "revision": 1,
                  "sourceSha256": "ee66f6e7855f1e9e60b84b9b5d455bbc96e665e6083e3c56aab92d10f9a7821e",
                  "worksheetId": "ms-g7-pya-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T60",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "89f5a3a8f0304a81a7d090eb3ef7a559",
                  "pb": "b07ff81e9bb54bcbb52a6b8a3dc3711b",
                  "pc": "2c6df4fe8f3c4e348ce031524b277cfa"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 41,
          "title": "שאלות מילוליות באמצעות משוואות",
          "description": "בחירת נעלם, בניית משוואה מתוך סיפור, פתרון ובדיקת סבירות התשובה.",
          "group": "m04",
          "icon": "speech",
          "noamTopicId": "G7-T41",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T41",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-wpc-01-r1",
              "label": "פתרון בעיות מילוליות במשוואה ובדיקת התאמה להקשר — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "50901031d953471497b540fabdcf5da5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t41-a-e-ms-20261115-wpc-01-r1",
                  "nativeExportSha256": "6cb77c4f8b95d0fe29ae59ad39b24f73d984e70f8395a029c3ce18a96cbe9940",
                  "pdfSha256": "c2334c1414e45f8b5c50e3988ebb35ae0f02cc029aeb7d49b8d1464d9ead19c2",
                  "revision": 1,
                  "sourceSha256": "4c44f356358310f155f37335d923d7ab03ffcb6fbfcef3eecbda66d0d09dd8c7",
                  "worksheetId": "ms-g7-wpc-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "91a70d8e7fd946e3978383bf862b3bb5",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t41-b-e-ms-20261115-wpc-01-r1",
                  "nativeExportSha256": "86b4a62a2f0a86f283185440f956fe13b1588a98b14c61df2d1b9fb2ccdcfa69",
                  "pdfSha256": "b407b5dd09930dd61dd7f57f20087f32d8cfca15851216f5a9cde9a47b446d83",
                  "revision": 1,
                  "sourceSha256": "d09d3796eea1631a6f631286b45edd7283284ca5d91bb8b8db8abbad43524831",
                  "worksheetId": "ms-g7-wpc-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "034912232f7f4b61a14e237c76ae8268",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t41-c-e-ms-20261115-wpc-01-r1",
                  "nativeExportSha256": "3d3873a6bce1e8c01615a4c2e7c622bd6d62c36351283c5d14067b26aeb1a592",
                  "pdfSha256": "23cae15c2bfe28f643bdf95855dcd2c28bd621d939a83f89193ee81d9232b851",
                  "revision": 1,
                  "sourceSha256": "534869dea5f23dbd8367ded0e473aa3221b3f09bf4377a050a773b4cdd322915",
                  "worksheetId": "ms-g7-wpc-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T71",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "50901031d953471497b540fabdcf5da5",
                  "pb": "91a70d8e7fd946e3978383bf862b3bb5",
                  "pc": "034912232f7f4b61a14e237c76ae8268"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-wpm-01-r1",
              "label": "מבעיה מילולית למשוואה: הגדרת נעלם ובניית מודל · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ef42d8c3dfcf4047bc337462b9e4c581",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t41-a-e-ms-20261117-wpm-01-r1",
                  "nativeExportSha256": "dfa35ed0029148d05dec1177829cc21667e52d39a7125094039cd3463de6cb43",
                  "pdfSha256": "4f1184579d19a772dbdf16a1a55beee5c56b0f72f7bd46674f8290162379e76e",
                  "revision": 1,
                  "sourceSha256": "579de6736df5af0f1aab8b46f0b4baf459a96d2d9e5aceea52afcada5cea77e5",
                  "worksheetId": "ms-g7-wpm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "0e3cfcbf03e3436cbc418295df22abee",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t41-b-e-ms-20261117-wpm-01-r1",
                  "nativeExportSha256": "ac2161cf002d559813300aae88ee8023d0d4ad1b8a9fa03543878618d2482165",
                  "pdfSha256": "224e3c0c93b26d10db6a09821ea06f5bd7db5a92710976874ff48b146bcda821",
                  "revision": 1,
                  "sourceSha256": "906d7210258a84518afec6da88ef6f5b5024b666b169464655ca9e912c0a22ef",
                  "worksheetId": "ms-g7-wpm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "e268ac6cb491411592789892e0e71a7a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t41-c-e-ms-20261117-wpm-01-r1",
                  "nativeExportSha256": "48f79f0c46f9487f35b7439478f88d2bc60b08635dd203d5cfb63d3fef3ee698",
                  "pdfSha256": "5ec5ad5aa6ee9a5c396c65a53ce2ec9b8db57bb89e794416c1372d6fbfca695e",
                  "revision": 1,
                  "sourceSha256": "d95277945e3e727a0730524bfec54e64f96cfabe679d93d7dc89e0644e47e866",
                  "worksheetId": "ms-g7-wpm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T70",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ef42d8c3dfcf4047bc337462b9e4c581",
                  "pb": "0e3cfcbf03e3436cbc418295df22abee",
                  "pc": "e268ac6cb491411592789892e0e71a7a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 45,
          "title": "שטחים ב׳ חלק 1 — מקבילית וטרפז",
          "description": "נוסחאות שטח מקבילית וטרפז, זיהוי הגובה ומציאת נתון חסר.",
          "group": "m04",
          "icon": "pgram",
          "noamTopicId": "G7-T45",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T45",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-apt-01-r1",
              "label": "שטח מקבילית וטרפז — תרגול וצורות מורכבות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c88fd53420e3453faa750d2bef87606b",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t45-a-e-ms-20261115-apt-01-r1",
                  "nativeExportSha256": "5c1c8b661008cdd4902a79f53d7745f4b9eb508b311a8d53e1d6e064a464a6e2",
                  "pdfSha256": "8ea384c05b31e78f77f3cd892a067505f4150285ac23ca52aada1725fd0904b5",
                  "revision": 1,
                  "sourceSha256": "f19ba2132405f15691768e67f3bc175477f0d849a2194af4d357361b518a2c8e",
                  "worksheetId": "ms-g7-apt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "0e92791368cd437cb51646743d386d74",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t45-b-e-ms-20261115-apt-01-r1",
                  "nativeExportSha256": "2376c3042137c6a22d260118f4a128f754a7cea3364c97b1efcbff217f6a920e",
                  "pdfSha256": "cde6829fb85e43cb2d41de22792c53cac43924cbb9890f848e475431ac92de35",
                  "revision": 1,
                  "sourceSha256": "fb9779ec4c4b865edf6412ee99056d895f09df6b0658b2e5ca9a759b6934c267",
                  "worksheetId": "ms-g7-apt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "34173090bfe14f1da13165d1f09e94cd",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t45-c-e-ms-20261115-apt-01-r1",
                  "nativeExportSha256": "01600c67ca5be917b5f46821fdef2802f3572024d75f2cf8c6c1870302516e2a",
                  "pdfSha256": "a1adc7fe6198c9af512f3763633403d44645838006ba6283a58d4a000408b758",
                  "revision": 1,
                  "sourceSha256": "7200dbebcc9571faae19964b367b2b161bae5f6c83cc3eb928bc1e23d670dc35",
                  "worksheetId": "ms-g7-apt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T58",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c88fd53420e3453faa750d2bef87606b",
                  "pb": "0e92791368cd437cb51646743d386d74",
                  "pc": "34173090bfe14f1da13165d1f09e94cd"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 46,
          "title": "שטחים ב׳ חלק 2 — מצולעים מורכבים",
          "description": "פירוק לצורות מוכרות, חיסור שטחים ושאלות משולבות.",
          "group": "m04",
          "icon": "lshape",
          "noamTopicId": "G7-T46",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T46",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-cpl-01-r1",
              "label": "שטחים של מצולעים מורכבים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "da6fdc37015b4f41993f1d44f2f8393a",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t46-a-e-ms-20261122-g7-cpl-01-r1",
                  "nativeExportSha256": "7439792408f6319a841b4e608bb6521ec3c3b291bb37fa06f1641272506b8696",
                  "pdfSha256": "f81b71a6b098673957adebd4460b998dc37456e91332ec99eeb26bd5a81c8524",
                  "revision": 1,
                  "sourceSha256": "b2657de2e7d074a2908af5299e2921ee866e494a79c3005244e7e286112eca83",
                  "worksheetId": "ms-g7-cpl-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "bba06ae82c54499a8c6e53a49935ab70",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t46-b-e-ms-20261122-g7-cpl-01-r1",
                  "nativeExportSha256": "b3477deefa17a8a2d4c35e8c66bd11a53b43a3f599a52ed9c935a1189bd8563d",
                  "pdfSha256": "0dad53f5db65de20aac0fbd9c0ffba2663c0e58ab8d999333dea3de0c6c6b753",
                  "revision": 1,
                  "sourceSha256": "e4e7a9163b39b46d0263a6dbad56f69d5d522f15b15c4e21b2cb61591ac31d7c",
                  "worksheetId": "ms-g7-cpl-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "58b4e6d6fd1a4a808b6c114d0c5c409e",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t46-c-e-ms-20261122-g7-cpl-01-r1",
                  "nativeExportSha256": "6a73a2778fdf6373943f86749788a982503634481ed129fa736ac4166fef2765",
                  "pdfSha256": "c21b22bff43a77c8d667e7d2ae4d7dda34c79473a331ebae7f65cba4bf1e8caf",
                  "revision": 1,
                  "sourceSha256": "dbe5e6ec287f0a9cf9f3387de596f47ec92bd763e534341e2bfebdb0055d601e",
                  "worksheetId": "ms-g7-cpl-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T138",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "da6fdc37015b4f41993f1d44f2f8393a",
                  "pb": "bba06ae82c54499a8c6e53a49935ab70",
                  "pc": "58b4e6d6fd1a4a808b6c114d0c5c409e"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 31,
          "title": "נקודות על גרף ברביע הראשון",
          "description": "סימון נקודות, מעבר בין טבלה לגרף, קריאת גרף ותיאור תהליכים.",
          "group": "m05",
          "icon": "point",
          "noamTopicId": "G7-T31",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T31",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-q1g-01-r1",
              "label": "נקודות על גרף ברביע הראשון — קריאת גרפים שימושיים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c3bdf86fc4d2475fa04517ef0ff1a1f4",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t31-a-e-ms-20261115-q1g-01-r1",
                  "nativeExportSha256": "fc0f924ed53620d6491d8ca3e3e713b5ffadae60adb55a7ca49988427e10c100",
                  "pdfSha256": "3e1d119e36f5f2f4519bad9fbc095f38bcc022ee8bb8e3bd70fe346a6b9ada21",
                  "revision": 1,
                  "sourceSha256": "2862f512a524568ffe329ae1441893cd34acd6f9d0b717c0739c6487fccffd3e",
                  "worksheetId": "ms-g7-q1g-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b3d98594ae154e26a90ec76d88d395c7",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t31-b-e-ms-20261115-q1g-01-r1",
                  "nativeExportSha256": "17cbd43c4daeb8185e90c5de63c1fbecd0b0715d34796d2021755c5e70d9dfc9",
                  "pdfSha256": "790011a680d911742d5770ebb22b454f33440d3fdd2a6ae12506ec8c7ae7f997",
                  "revision": 1,
                  "sourceSha256": "84b1822c3825305acb87c834abc2995a16183c5eaf00a60ed519f024e27c29d4",
                  "worksheetId": "ms-g7-q1g-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "17f612216a5c472c87fbf6537fca0d51",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t31-c-e-ms-20261115-q1g-01-r1",
                  "nativeExportSha256": "f9dd0d254082f214d507959cc54e83562be9457aff36d50a875e8446ab6c23e2",
                  "pdfSha256": "f681fe39487638fab8dc404b7466f58001e70c3521eb743019c6489e34063083",
                  "revision": 1,
                  "sourceSha256": "e4fb7038a5a0b2102857885d52bfd8d0a13080798b77d51eb98dd450204f029c",
                  "worksheetId": "ms-g7-q1g-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T62",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c3bdf86fc4d2475fa04517ef0ff1a1f4",
                  "pb": "b3d98594ae154e26a90ec76d88d395c7",
                  "pc": "17f612216a5c472c87fbf6537fca0d51"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 44,
          "title": "חישובי היקף — צורות מורכבות ואלגברה",
          "description": "היקף מצולעים מורכבים, ביטוי היקף באמצעות משתנה והשוואת היקפים.",
          "group": "m05",
          "icon": "dashrect",
          "noamTopicId": "G7-T44",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T44",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-per-01-r1",
              "label": "היקפים של צורות מורכבות ואורכי מסלולים — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3bd8969ae28240e9bfe1b77e81170804",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t44-a-e-ms-20261115-per-01-r1",
                  "nativeExportSha256": "35a09dbeddc510163b85f8ac232a3072566bfa5e82ef04e60553c3bd6a1c4b05",
                  "pdfSha256": "821dd1b9146e5874af5dd8ab00d6001fcdd49222793f18f4fb36a96dfbffd589",
                  "revision": 1,
                  "sourceSha256": "3e59b03ba783ae379154a3366695d66bb3b80ac67644c83be31f26e3414d0cb9",
                  "worksheetId": "ms-g7-per-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "21cd875e8a8947afae1f0b3415a99942",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t44-b-e-ms-20261115-per-01-r1",
                  "nativeExportSha256": "230840ba3d2cbdad0a63b7e721213568103a95401e45337c8add28a0976a6cf8",
                  "pdfSha256": "2f6921868a11b97e31e88e9424984f6010f37b00b52c29ffa05071fa6db7c508",
                  "revision": 1,
                  "sourceSha256": "f4d0cc729ff77b1c8ca8a958a6e19c9a695e9096ed97c53138b5dab87f1a0fdf",
                  "worksheetId": "ms-g7-per-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "fb3125f910bb47d19a75e050bbbf0396",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t44-c-e-ms-20261115-per-01-r1",
                  "nativeExportSha256": "a3269da526c7e0d3d2f5714e13f85b34e549ee4e153171e004853e24cd0afd57",
                  "pdfSha256": "2758d599faef1b5e2fe95b8e2b566fde92082a4f6a767b5b99121e7d2f3801db",
                  "revision": 1,
                  "sourceSha256": "9344dd2180c3024806527a4e3784241e4aca3088d0ca92605cbfdf6aadeca0c5",
                  "worksheetId": "ms-g7-per-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T75",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3bd8969ae28240e9bfe1b77e81170804",
                  "pb": "21cd875e8a8947afae1f0b3415a99942",
                  "pc": "fb3125f910bb47d19a75e050bbbf0396"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 47,
          "title": "מנסרה משולשת חלק 1 — מבנה ונפח",
          "description": "זיהוי המנסרה, בסיסים, מקצועות וגובה, חישוב נפח ומציאת נתון חסר.",
          "group": "m05",
          "icon": "prism",
          "noamTopicId": "G7-T47",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T47",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-tpv-01-r1",
              "label": "מנסרה משולשת ישרה — מבנה ונפח · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "88be7002006f45e885e400988b092e7b",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t47-a-e-ms-20261122-g7-tpv-01-r1",
                  "nativeExportSha256": "e9417b2c398c7e12818b383f1e4ca2e563e9a9047ae662b453f8b0ee046fc7c3",
                  "pdfSha256": "15503c02b579d92499f7c8d5688d42fd617b68c349089f5271ed8e2591746785",
                  "revision": 1,
                  "sourceSha256": "543d83cac97478e162742d7da5ba9238f77765a9880c7aba9bca49661fac152a",
                  "worksheetId": "ms-g7-tpv-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "20926dd5bdf3482098cf42e96a8b921e",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t47-b-e-ms-20261122-g7-tpv-01-r1",
                  "nativeExportSha256": "42901d612d5490c6a605b4c1c646d343504b3902c39709164b1f477e7b3446b7",
                  "pdfSha256": "3dc192cdcf84b1a5eed4088abb4fc90b0342c593735c1fa40772d8570900cff1",
                  "revision": 1,
                  "sourceSha256": "c5d52528ef33dde4c005a2c318476a624326249d4824e6bb7b12f4313df8ef6d",
                  "worksheetId": "ms-g7-tpv-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "48e82fb6f5aa430f91f6c172e1ec11c9",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t47-c-e-ms-20261122-g7-tpv-01-r1",
                  "nativeExportSha256": "8a244e3e7b1b1e57092bf99e2987f70fb0621322d4cb31080a1fe4acdf39424c",
                  "pdfSha256": "d3bcb7a7f34492e5c099f02c91fa760808d88dd632e737300ce16c0228b579de",
                  "revision": 1,
                  "sourceSha256": "6f5604ee1440d50142908b43a7d6996b4f124fefd04ba3b8b60a6113a222eb30",
                  "worksheetId": "ms-g7-tpv-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T139",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "88be7002006f45e885e400988b092e7b",
                  "pb": "20926dd5bdf3482098cf42e96a8b921e",
                  "pc": "48e82fb6f5aa430f91f6c172e1ec11c9"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 48,
          "title": "מנסרה משולשת חלק 2 — שטח פנים",
          "description": "פריסת המנסרה, שטח המעטפת, שטח הבסיסים ושטח הפנים הכולל.",
          "group": "m05",
          "icon": "prism",
          "noamTopicId": "G7-T48",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T48",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-prs-01-r1",
              "label": "מנסרה משולשת ישרה — מבנה, פריסה, שטח פנים ונפח · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "591b47b0dee64085af5d995ea326f94a",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t48-a-e-ms-20261117-prs-01-r1",
                  "nativeExportSha256": "86f6fb7340622ebdd28d0ae237c05a9d7144976e5c433270cf070b6701ac4a3f",
                  "pdfSha256": "d4c30a7fe8da8444bd4b4c6328277c3fa05053bc91bed134725c6697e8873efd",
                  "revision": 1,
                  "sourceSha256": "c475e9def4c0309a68f3ea9c94a544d8b3ddc417b6e7eb7ab7406fa81db52fc3",
                  "worksheetId": "ms-g7-prs-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "3e4d1d72f4f74b4ca12b2e602dd46453",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t48-b-e-ms-20261117-prs-01-r1",
                  "nativeExportSha256": "b80dd2523e25bc929927e44e37aac444c10b5b0964c80ad24c038929a5283932",
                  "pdfSha256": "dd7ccc1b2e5fc1ab313a8e59674c0617eeabf0c896416e0e46998bf60daafae7",
                  "revision": 1,
                  "sourceSha256": "91450f2e017a292cbbb060d3721b0abc94669f3d261ed9dcbbda8dc1f72424c7",
                  "worksheetId": "ms-g7-prs-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "a194d9e6f4c24e588b8069af66fea49d",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t48-c-e-ms-20261117-prs-01-r1",
                  "nativeExportSha256": "f1b84fb909ec0da7aa4e311cd3d5a50b467f80abcd73f15a1ad238dc9c66e6a6",
                  "pdfSha256": "2d71c67e2ad26bfab74902e21be3da553dcddc0545461928e4b04b9acf7c14e7",
                  "revision": 1,
                  "sourceSha256": "91d85fd4010ac657662ac0e0c395244116174d41805796038198a34b5754f4d7",
                  "worksheetId": "ms-g7-prs-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T73",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "591b47b0dee64085af5d995ea326f94a",
                  "pb": "3e4d1d72f4f74b4ca12b2e602dd46453",
                  "pc": "a194d9e6f4c24e588b8069af66fea49d"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 16,
          "title": "משולש שווה־צלעות — העמקה ורשות",
          "description": "תכונות וסימטריה, גובה ותיכון ושאלות אתגר ורשות.",
          "group": "m06",
          "icon": "star",
          "noamTopicId": "G7-T16",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T16",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g7-eqt-01-r1",
              "label": "משולש שווה־צלעות — העמקה ורשות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "1c0a851610c24ca680f7e68db29e8bab",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t16-a-e-ms-20261122-g7-eqt-01-r1",
                  "nativeExportSha256": "5dcc9e0f2fd30de70b1e2dbcb131f3ac600666a3dda92415947db9d6ef23adb6",
                  "pdfSha256": "530bfb494eb4ff29225ae43c899bc2c3384f55c5363725610259553181a202cb",
                  "revision": 1,
                  "sourceSha256": "b115dc0ecc3b1e47e0f54d6d973af25088de51b97d6c88be11385b41c13fbb8c",
                  "worksheetId": "ms-g7-eqt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "4b4eeb155ac54434bde30bb00a98bfa7",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t16-b-e-ms-20261122-g7-eqt-01-r1",
                  "nativeExportSha256": "375ec5df2ce22e263770074580ce7be3a548664aae78185c17f5017f972b3aa5",
                  "pdfSha256": "577947fee21aefcece1aabe8a050b817e57ec75f60c0cbb2fffdbd8976a5ef30",
                  "revision": 1,
                  "sourceSha256": "9ce51a9a8c9723d9251a60c169b34343b3a48c901578c7545256c8a0164429c1",
                  "worksheetId": "ms-g7-eqt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "fde63e089ff04fb2b25a0ab83c78c39a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t16-c-e-ms-20261122-g7-eqt-01-r1",
                  "nativeExportSha256": "fdcec7284fc478926a27b14e512509ffbc9b002be14ef702914cd776747ba618",
                  "pdfSha256": "400dd2c0b4a5ebe0427d7706a1e9da9b1c98fd4d5ecb669ec59995730b4c343f",
                  "revision": 1,
                  "sourceSha256": "cd089c2492cdc197f232f7fe8a46f1d351064d3b13858da20753b6db69a5f78b",
                  "worksheetId": "ms-g7-eqt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T135",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "1c0a851610c24ca680f7e68db29e8bab",
                  "pb": "4b4eeb155ac54434bde30bb00a98bfa7",
                  "pc": "fde63e089ff04fb2b25a0ab83c78c39a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 49,
          "title": "חזרה שנתית",
          "description": "חזרה מסכמת על נושאי כיתה ז׳, בשלוש רמות.",
          "group": "m06",
          "icon": "clipboard",
          "noamTopicId": "G7-T49",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T49",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g7-ann-01-r1",
              "label": "חזרה שנתית בכיתה ז׳ · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b0a9541df5394b109da6b0129ad1a1f5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t49-a-e-ms-20261123-g7-ann-01-r1",
                  "pdfSha256": "c46d4540d446dbbb435f8d673ce1613aa4d4def25673de4ea44e69fa6c6bbe13",
                  "revision": 1,
                  "sourceSha256": "7b70be7ba80536b69723d7c08740978937297dddc7bff3ebbefefaf87ecc00fa",
                  "worksheetId": "ms-g7-ann-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "6fe06930101344128038cc0f36b08e57",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t49-b-e-ms-20261123-g7-ann-01-r1",
                  "pdfSha256": "74759e51b742c65f1fb4ec7f121c9ea1558e8d73fa64f096991147dfe669235d",
                  "revision": 1,
                  "sourceSha256": "e3ed01c6bef25cca4998a26a5002428e8e1638614007ab2278707989f2f67e49",
                  "worksheetId": "ms-g7-ann-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "ee23f0a89e154b71af0e2666693a1b8d",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t49-c-e-ms-20261123-g7-ann-01-r1",
                  "pdfSha256": "83966b128380ac330d1f88d8d8dba382e8775bbb9d8ce6c1dd35c6cab2430304",
                  "revision": 1,
                  "sourceSha256": "951e572550db94089907372cc888510bd60c55d27ce3f0e9472f0bc1aeb24bfd",
                  "worksheetId": "ms-g7-ann-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T140",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b0a9541df5394b109da6b0129ad1a1f5",
                  "pb": "6fe06930101344128038cc0f36b08e57",
                  "pc": "ee23f0a89e154b71af0e2666693a1b8d"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "f87981228f29d1986f1258c2f0e70d43a57a380b8f6f928498bb7ebdb6099c12",
                "independentReviewSha256": "e96c0f0d41c98e2a53db23f4e37b302ce604f23c7483b42518d8e92233fe9674",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 50,
          "title": "משימת הערכה 1",
          "description": "משימת הערכה ראשונה בכיתה ז׳, בשלוש רמות.",
          "group": "m11",
          "icon": "clipboard",
          "noamTopicId": "G7-T50",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G7-T50",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "assessmentPdfEvidence": {
                "freezeSha256": "eecfcd11e7cc4de158397a6aeb5743990a0f3ba30732853d4d345129c742969d",
                "independentReviewSha256": "81e39fda9a6b40aaf8d835fac22648ddd1be73c31f5616983babbfd0a3c73b63",
                "kind": "assessment-questions-only",
                "scopeApprovalSha256": "ca4ce1772bbdd0df3d1d77d12d04f08232d24e7fd8c7affd985a80945d256e1c"
              },
              "editionId": "ms-20261122-g7-ast-01-r1",
              "label": "משימת הערכה 1 · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "bdcceeefca624eb8891db34e962fcca2",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g7-t50-a-e-ms-20261122-g7-ast-01-r1",
                  "pdfSha256": "5ff5ffe2f35e0ff5b333d0fff2a691c38db2addf528c99167b3969422fe2e02d",
                  "revision": 1,
                  "sourceSha256": "5f67f148af1442441e17e17344cafd441e59b23df02a993914a94e0a17d2cb53",
                  "worksheetId": "ms-g7-ast-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "3a963bbf782f43778cda26b6a0591ad7",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g7-t50-b-e-ms-20261122-g7-ast-01-r1",
                  "pdfSha256": "b0cb5dc2eee858998e54ff5105386ae7311b189f7bdb522d2ce5406b7d5a6fb5",
                  "revision": 1,
                  "sourceSha256": "7d3f888aa7321193c59756e73b3e83d71c98153f06e1a4db049caccb1bdf9108",
                  "worksheetId": "ms-g7-ast-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "339c40619a5e4577b04ea64fe98ba4b4",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g7-t50-c-e-ms-20261122-g7-ast-01-r1",
                  "pdfSha256": "814eb1686a6cdec037546896c9c515d8adb389ceb5c9a7b361685dadf8e5cbe7",
                  "revision": 1,
                  "sourceSha256": "c7e497bca3ddf3c823495b7ec1812f876a379c7dd9f5eec8b0c18b947dc7159f",
                  "worksheetId": "ms-g7-ast-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G7-T141",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "bdcceeefca624eb8891db34e962fcca2",
                  "pb": "3a963bbf782f43778cda26b6a0591ad7",
                  "pc": "339c40619a5e4577b04ea64fe98ba4b4"
                }
              },
              "status": "published"
            }
          ]
        }
      ]
    },
    {
      "grade": 8,
      "label": "כיתה ח׳",
      "emoji": "🧪",
      "groups": [
        {
          "key": "alg",
          "label": "אלגברה ומשוואות",
          "reducedProgram": false
        },
        {
          "key": "fun",
          "label": "פונקציות",
          "reducedProgram": false
        },
        {
          "key": "ratio",
          "label": "יחס, אחוזים וקנה מידה",
          "reducedProgram": false
        },
        {
          "key": "data",
          "label": "נתונים, סטטיסטיקה והסתברות",
          "reducedProgram": false
        },
        {
          "key": "model",
          "label": "מידול",
          "reducedProgram": false
        },
        {
          "key": "geo",
          "label": "גאומטריה",
          "reducedProgram": false
        },
        {
          "key": "solid",
          "label": "שורשים, פיתגורס וגופים",
          "reducedProgram": false
        },
        {
          "key": "synth",
          "label": "שילוב, הרחבה והערכה",
          "reducedProgram": false
        },
        {
          "key": "support",
          "label": "תמיכה ואבחון",
          "reducedProgram": false
        },
        {
          "key": "deep",
          "label": "העמקה",
          "reducedProgram": false
        }
      ],
      "topics": [
        {
          "id": 1,
          "title": "אבחון קדם־ידע",
          "description": "מיפוי ידע מכיתה ז׳ לפני תחילת השנה — מספרים מכוונים, ביטויים אלגבריים ושברים.",
          "group": "support",
          "icon": "magnify",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T01",
            "aiHintShown": false,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g8-dgn-01-r1",
              "label": "אבחון קדם־ידע לפתיחת כיתה ח׳ · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "bffb88a1deeb4db89730057b82354757",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t1-a-e-ms-20261123-g8-dgn-01-r1",
                  "pdfSha256": "17895a60e16ca1c45e95162525678ac1bc24522ae08c0ceda005c7dfce327879",
                  "revision": 1,
                  "sourceSha256": "67c4de4fc7f96cc38be8cc620d2c6aaa6f68f7d684fecfd2c65a58dc99897eeb",
                  "worksheetId": "ms-g8-dgn-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b25e007a592147d3b80a222476147ded",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t1-b-e-ms-20261123-g8-dgn-01-r1",
                  "pdfSha256": "18931048af529a9ab013f5a1f7fceb9ac0aa7d26b3616c51f3fcf65821581c55",
                  "revision": 1,
                  "sourceSha256": "2c028eddfc2f3f2d308b89e00c360ee8fd072977d3b72183a4d05803cbdf10a5",
                  "worksheetId": "ms-g8-dgn-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "825a9303f15d4b4f8cee49fc00cebeef",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t1-c-e-ms-20261123-g8-dgn-01-r1",
                  "pdfSha256": "ddb93cb7bd1c12acbcd03f8614ffdc558ac0c63a4c1bdaf1e8a2f86a7c380d8d",
                  "revision": 1,
                  "sourceSha256": "de3311ad1a4b54c6192cbf4551d8ce36fdb8f9dc7e3a86dbe7c114bde384a853",
                  "worksheetId": "ms-g8-dgn-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T154",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "bffb88a1deeb4db89730057b82354757",
                  "pb": "b25e007a592147d3b80a222476147ded",
                  "pc": "825a9303f15d4b4f8cee49fc00cebeef"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "5f1bf287077914227ac8c0a511f4b9f9c53a59ea51e6c66dc19969d79a0c306b",
                "independentReviewSha256": "dc3614045dec08458acb34fbafc16c71e9bf2cff187f4fc4e12036eaade5ec47",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 2,
          "title": "משוואות ליניאריות",
          "description": "פתרון משוואות מדרגה ראשונה, כינוס איברים, העברת אגפים, פתיחת סוגריים ובדיקת פתרון.",
          "group": "alg",
          "icon": "scale",
          "noamTopicId": "G8-T02",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T02",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-leq-01-r1",
              "label": "פתרון משוואות ליניאריות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "6faec08c11844189a49091a432609405",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t2-a-e-ms-20261122-g8-leq-01-r1",
                  "nativeExportSha256": "cb648d2459920892446be65b4be1dd3abfb4f52b1b97ec1217ab5145e215f691",
                  "pdfSha256": "c1d6f2f6ead33284de0b0f637dd1e2ecd2d6d215bad05071d9dfebe37c8b92d4",
                  "revision": 1,
                  "sourceSha256": "80cb5ec1ad87a34abe3a1446356c324416565ad366b7e119c619159f1f38c531",
                  "worksheetId": "ms-g8-leq-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "d77bda243afe44839a63ecb899709ccf",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t2-b-e-ms-20261122-g8-leq-01-r1",
                  "nativeExportSha256": "2d1448251560ff8dc6c34e838df96a67bbd2b77c01efaaad2528ae711d4defd4",
                  "pdfSha256": "463e706f11bf8d0aa5b9c988919d164a54010882b05a979d87fec7a50430aac2",
                  "revision": 1,
                  "sourceSha256": "86c080cb45c45472af3183c37f3542e955bc2e5e9f6cb8ee773e18d15324e4b5",
                  "worksheetId": "ms-g8-leq-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "5714b85febf74e3eb85e9429ad900a4c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t2-c-e-ms-20261122-g8-leq-01-r1",
                  "nativeExportSha256": "06e26bdab33bb26fd972822d765c6ee314c89d8c2e82e19521a9dc15ccea7f10",
                  "pdfSha256": "3f6e888a000b239e99a74750fb2cd2ed20193688f8e91580792f2baae2cb531c",
                  "revision": 1,
                  "sourceSha256": "b5c958e055c60c1fbe71956e265a8c06d1b16886dcfa4c953c1f4106fede1d88",
                  "worksheetId": "ms-g8-leq-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T149",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "6faec08c11844189a49091a432609405",
                  "pb": "d77bda243afe44839a63ecb899709ccf",
                  "pc": "5714b85febf74e3eb85e9429ad900a4c"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 3,
          "title": "מכנים מספריים",
          "description": "משוואות עם שברים, מכנה משותף, הכפלה בכל המשוואה ופישוט לפני פתרון.",
          "group": "alg",
          "icon": "frac",
          "noamTopicId": "G8-T03",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T03",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-wpe-01-r1",
              "label": "משוואות עם מכנים מספריים ומשוואות מיוחדות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "4ff03af80d80446aa3c5a407ebf69289",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t3-a-e-ms-20261117-wpe-01-r1",
                  "nativeExportSha256": "886fedb5fa038ad3bc478eb2fdfcf6c9b5cf2d2bbc010f231ca3155bcc34fab4",
                  "pdfSha256": "bd71d7bc515e52cd6289f6bb6105245aa967f0c6f448073e39702b4c42a5bf56",
                  "revision": 1,
                  "sourceSha256": "22edf968e846162a083dc0e4373132da0e74634f90d01bf1a39f77579796f206",
                  "worksheetId": "ms-g8-wpe-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f3995a46448942abb3b33b69f9de1b4f",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t3-b-e-ms-20261117-wpe-01-r1",
                  "nativeExportSha256": "538cea29ad298576254f6cc91e60eab5043707e73b29d450a1b0fda7b16b30c0",
                  "pdfSha256": "e0ad31e9ea3b320f4ed7c3e87f52635eefbce0aa52be64c4fbf12d8c42f54e2e",
                  "revision": 1,
                  "sourceSha256": "150ff1cc4fd392115c004943b389aa91cb5fcf5af031caba334d4210ba587854",
                  "worksheetId": "ms-g8-wpe-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2ea6a51139ec4535a122c2f24d459ae3",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t3-c-e-ms-20261117-wpe-01-r1",
                  "nativeExportSha256": "3fc1723b8c3be7146f69e7caaaebe03403854daeb289d1a6c7c6d1faca473804",
                  "pdfSha256": "97108c458e654486d561233dcd2289c1357f9c55ae29bc7677445e3f2340a14c",
                  "revision": 1,
                  "sourceSha256": "d5243eaf9c0b3475257d20e5002de5c204d5155b80864042d92a4703c5cf3ef7",
                  "worksheetId": "ms-g8-wpe-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T70",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "4ff03af80d80446aa3c5a407ebf69289",
                  "pb": "f3995a46448942abb3b33b69f9de1b4f",
                  "pc": "2ea6a51139ec4535a122c2f24d459ae3"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 4,
          "title": "יחס ופרופורציה",
          "description": "יחס בין גדלים, חלוקה לפי יחס, פרופורציה ישרה והפוכה ובעיות יישום.",
          "group": "ratio",
          "icon": "ratio",
          "noamTopicId": "G8-T24",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T24",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-rat-01-r1",
              "label": "יחס וחלוקה ביחס נתון, פרופורציה וקנה מידה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "eb5c82cdae23439192002a2ae5a09987",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t4-a-e-ms-20261118-rat-01-r1",
                  "nativeExportSha256": "6e2ded9e676ed97bbbd9f5539e134d7c2ab603296b80d7ebcf19f9685aee122f",
                  "pdfSha256": "c888827e47c5cc329a7bf7c0cb72067a7e4ca50b7bc7b2c49696961b9f8b2998",
                  "revision": 1,
                  "sourceSha256": "ff099fe8f3dd2787ef0c41b934e3a2beceb0445ef3c5085c78c1979099376d76",
                  "worksheetId": "ms-g8-rat-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "51ca7fa23d764c71adbbcaa24586e3c7",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t4-b-e-ms-20261118-rat-01-r1",
                  "nativeExportSha256": "bb4cbab21e1280301314a3c58670ceda008473a2c94a85edf728ec402ba3171b",
                  "pdfSha256": "8e776b88352adb6a6df79080063b296d9664a29ea03776c5ce3bad8300b8870a",
                  "revision": 1,
                  "sourceSha256": "4e8024a64f5852feba1dee61dac10b17b1de13d4b1dcc0acd35ed60c65c951b7",
                  "worksheetId": "ms-g8-rat-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "0ea79c5b38184007a3d7862c1339164b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t4-c-e-ms-20261118-rat-01-r1",
                  "nativeExportSha256": "f0f41f58626084d748508aa61576e200c29dba816f09bd5e331b644fc2dc2a4b",
                  "pdfSha256": "94bfccbd90b7c79c697f0cb26cd6aeb5e922db8b7b60e43fe749783c8eb65ec3",
                  "revision": 1,
                  "sourceSha256": "6bfb7e1b052ab783254c5b7e9bbd9fa2fa0b8fb82762a8d75c53cd413ff93388",
                  "worksheetId": "ms-g8-rat-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T94",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "eb5c82cdae23439192002a2ae5a09987",
                  "pb": "51ca7fa23d764c71adbbcaa24586e3c7",
                  "pc": "0ea79c5b38184007a3d7862c1339164b"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 5,
          "title": "קנה מידה",
          "description": "קריאת מפות ותרשימים, חישוב מרחקים ואורכים אמיתיים והשפעת קנה המידה על שטח.",
          "group": "ratio",
          "icon": "map",
          "noamTopicId": "G8-T25",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T25",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-scl-01-r1",
              "label": "קנה מידה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c898d4573a694a55aa889c4ec63d033f",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t5-a-e-ms-20261122-g8-scl-01-r1",
                  "nativeExportSha256": "946679b806311d9a662bd182381cbfc22201abbbb34f2d87a7fc119a884f59f3",
                  "pdfSha256": "045d2c38c6fc0155e2ba181f567ebbc797fb2e85da043256fba1b2467bbce450",
                  "revision": 1,
                  "sourceSha256": "296ceef284dd1d9b880eb9c2b7729d7c78f109a740cc76ddd8399d30a64b70a8",
                  "worksheetId": "ms-g8-scl-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "82da27477d7f4705b552c0c1139c8308",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t5-b-e-ms-20261122-g8-scl-01-r1",
                  "nativeExportSha256": "84248ea86f40a54dc59b2a43fba4109b453f8f78301e2fcf08180978c43942da",
                  "pdfSha256": "a915d7f9583286a85aca44b5ff7ec86980136c1398ef31d52a01b6b82bbd2542",
                  "revision": 1,
                  "sourceSha256": "6e2f711f02f3dbd71d2a4b66d6d7f50adde149c9b53fbf39252ad1f503298224",
                  "worksheetId": "ms-g8-scl-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "35bd26614a8740d4ab3539eae70caa72",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t5-c-e-ms-20261122-g8-scl-01-r1",
                  "nativeExportSha256": "2775700f4a920f18b6d1bf14b64345aab09dfd7d00d01049a1fdb6cef8871753",
                  "pdfSha256": "5d89ba1f38ae7dd1525622ca2f08e143024bc856f0cd45a68596acab429dc052",
                  "revision": 1,
                  "sourceSha256": "4047b114e2fc1232b06d61b45d6aea94fa07e30859380109b2a32526322c95a7",
                  "worksheetId": "ms-g8-scl-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T150",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c898d4573a694a55aa889c4ec63d033f",
                  "pb": "82da27477d7f4705b552c0c1139c8308",
                  "pc": "35bd26614a8740d4ab3539eae70caa72"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 6,
          "title": "אחוזים — ייצוגים",
          "description": "מעבר בין שבר פשוט, שבר עשרוני ואחוז, חישוב אחוז מכמות ואחוז שלם.",
          "group": "ratio",
          "icon": "percent",
          "noamTopicId": "G8-T20",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T20",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-prp-01-r1",
              "label": "אחוזים — ייצוגים: שבר, מספר עשרוני ואחוז; אחוז מכמות והשלם · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "1e28316f67af410d998cc45597fa7db7",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t6-a-e-ms-20261119-prp-01-r1",
                  "nativeExportSha256": "703059e8cf1e9592cf593ae6e4716bc89d1412f8592a075c8db837b2a7b60029",
                  "pdfSha256": "d889ecfe852c4c2a7e3be1a0809b6093cc0efdb15e49f8bca718efbda7a2fdaa",
                  "revision": 1,
                  "sourceSha256": "9f4db05cec8121c0c97c55eb43449e8afd97e1ea7fea19eeb547c274df21d79b",
                  "worksheetId": "ms-g8-prp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "cc8bd95bc004435b88c227280b25fac1",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t6-b-e-ms-20261119-prp-01-r1",
                  "nativeExportSha256": "6206b67a4eb499fa41cfc728f3223a2b7ba91732f7441a9d5a6e64545feb8c6c",
                  "pdfSha256": "b8ef3b7e7344c26acaa5221168d53f1482579364b47db4c69a31d0e11c171925",
                  "revision": 1,
                  "sourceSha256": "ef4db4fa54b1dbee9e8548462068a530f89703d8bbc0d414c09033afe4f8955f",
                  "worksheetId": "ms-g8-prp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "dbc84ab5251c4b9f8e75493f664f7e9d",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t6-c-e-ms-20261119-prp-01-r1",
                  "nativeExportSha256": "711f9c76a4292a244a1a09e487509263fe5dc5a78248b076844d934a491fbc2b",
                  "pdfSha256": "6de5da34c4e57d9426c6afa9cc147e25fd1ab371094969512542202c541dbebd",
                  "revision": 1,
                  "sourceSha256": "1110d1eef45ce83209fce29d2b34800e8eaec54695d1f4f2c4c0e31def9b88f4",
                  "worksheetId": "ms-g8-prp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T120",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "1e28316f67af410d998cc45597fa7db7",
                  "pb": "cc8bd95bc004435b88c227280b25fac1",
                  "pc": "dbc84ab5251c4b9f8e75493f664f7e9d"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 7,
          "title": "בעיות אחוזים",
          "description": "מציאת החלק, השלם ואחוז, הנחות ותוספות, מע״מ, ריבית ובעיות מהחיים.",
          "group": "ratio",
          "icon": "tag",
          "noamTopicId": "G8-T21",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T21",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-pct-01-r1",
              "label": "אחוזים: חלק ושלם, שינוי ושני שלבים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "25ac5e70e90641f68cc0ca93530d6b46",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t7-a-e-ms-20261117-pct-01-r1",
                  "nativeExportSha256": "1ccb1d78611da9dbf327ef61e234de91c06d4fb88e9c95f5fa54fc253b8ebcf1",
                  "pdfSha256": "f00a8f45446982a77278b064b3724b96619b80a53f73e9099a183378f82f4ba7",
                  "revision": 1,
                  "sourceSha256": "1fcd4c0f279a19b1e51df4adc67d38cab404bca54d655f18b1ce561556a4074d",
                  "worksheetId": "ms-g8-pct-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b868caa405744f8bba0cc69fe30689ea",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t7-b-e-ms-20261117-pct-01-r1",
                  "nativeExportSha256": "1569678ea5b89b905192d858e8bdad1e5e8fff6f09dd8d7b4a1d097087b60e62",
                  "pdfSha256": "c5622e3edc989aef92269470cba7e30990ae7abbc8bccd1eb2c699e26abae11d",
                  "revision": 1,
                  "sourceSha256": "8f7755e80d478dc52dfe0382dd3b1db7e26f2f3844d4db53efdf2b4063161fb5",
                  "worksheetId": "ms-g8-pct-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "436166eb0471404782ff94f35f271e00",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t7-c-e-ms-20261117-pct-01-r1",
                  "nativeExportSha256": "dc915cf43a336171ef790497fb2aa6f94f6d0252e6afed93856b3ffd3b837e08",
                  "pdfSha256": "726a44bf8825eb5b491f30831d5d3c1f73f75f98dc1927385bd00aa678714c9b",
                  "revision": 1,
                  "sourceSha256": "44e6ae5a5d4e798409cdef133fa057d4abd4c2072cf3206cd32430a77a77b395",
                  "worksheetId": "ms-g8-pct-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T98",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "25ac5e70e90641f68cc0ca93530d6b46",
                  "pb": "b868caa405744f8bba0cc69fe30689ea",
                  "pc": "436166eb0471404782ff94f35f271e00"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 8,
          "title": "שינוי באחוזים",
          "description": "עלייה וירידה באחוזים, חישוב אחוז השינוי והמעבר מערך התחלתי לערך סופי.",
          "group": "ratio",
          "icon": "updown",
          "noamTopicId": "G8-T22",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T22",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-pch-01-r1",
              "label": "שינוי באחוזים: עלייה וירידה, אחוז השינוי והערך ההתחלתי · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "8f43dd5c101f426d9ed4feb998af1b0c",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t8-a-e-ms-20261119-pch-01-r1",
                  "nativeExportSha256": "c60edb8d42fb17b00347c09747a02a3c7a0855aaf358eddaeadef06683dd5cc9",
                  "pdfSha256": "d76b0bd34b91ce58c888ad9157bda979099de9e58248733ee340c86b54f21e17",
                  "revision": 1,
                  "sourceSha256": "b7f2e81f9065f73200b16c9c828ab22fcf0eb2981d932454af50815b42185802",
                  "worksheetId": "ms-g8-pch-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "d1de7b88fec54888a6a9ed437cde2e04",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t8-b-e-ms-20261119-pch-01-r1",
                  "nativeExportSha256": "b3553f9f6476456c8afcf122421166cfa18d02c8f781630d82a808c77c2da28e",
                  "pdfSha256": "94292de5894eceac6e182bdb7597a7dbbce7f4d248f2d3b74a36009566842bb7",
                  "revision": 1,
                  "sourceSha256": "5bd2f7b5ea00136d3a3d8328d99e9510dc66df0856d9e397cc8d1f2f32060613",
                  "worksheetId": "ms-g8-pch-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "7151a0cbf8324f148aca828bd7a39d72",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t8-c-e-ms-20261119-pch-01-r1",
                  "nativeExportSha256": "e0231c927e42a2edbc8d5da3ea595f5a160f8373dbbdbcdc5dbbea7393a20c47",
                  "pdfSha256": "782eb8e7fd73fdf273c270ecc62e9c04fdf87b50749b7d40fd3656de7444c9b7",
                  "revision": 1,
                  "sourceSha256": "8e7b33da589a2863ce3c035f131067a7b615ee00f29aaf59cc4394ee0dc61ba8",
                  "worksheetId": "ms-g8-pch-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T121",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "8f43dd5c101f426d9ed4feb998af1b0c",
                  "pb": "d1de7b88fec54888a6a9ed437cde2e04",
                  "pc": "7151a0cbf8324f148aca828bd7a39d72"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 9,
          "title": "שינויים עוקבים",
          "description": "שני שינויים ברצף, אחוז השינוי הכולל, ומדוע ירידה ועלייה שוות אינן מחזירות למחיר המקורי.",
          "group": "ratio",
          "icon": "steps",
          "noamTopicId": "G8-T23",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T23",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-spc-01-r1",
              "label": "שינויים עוקבים באחוזים: המכפיל הכולל, אחוז השינוי הכולל וחזרה לערך שבהתחלה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "4c8e26d4b4ba4e1e8b0130b463949cb9",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t9-a-e-ms-20261119-spc-01-r1",
                  "nativeExportSha256": "89738423ba056d713318099819692028ae51e7208b245b295e639e2939055402",
                  "pdfSha256": "c5c9cbcd8a55f892477557ec4138a608720de6773181fa07b10afeb2a0e59614",
                  "revision": 1,
                  "sourceSha256": "0c5c50920bb31b25d0098957c193ad1123f045b3e4e7a2ae2d6e0dedacfce727",
                  "worksheetId": "ms-g8-spc-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "258b984315d646b8a8b124148d0bb339",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t9-b-e-ms-20261119-spc-01-r1",
                  "nativeExportSha256": "fbde251fda4131eaa59164a78d099a0eca6935bd3f599efab7ab7df746f05cde",
                  "pdfSha256": "8a5ef195c7a88bbd7e65d0c2301f32b85030c81683984af9bcd3296d92d66fd8",
                  "revision": 1,
                  "sourceSha256": "a5b973d9180f24ec8615ae1015c285f681b6f7674e1d462be33a2d992718266d",
                  "worksheetId": "ms-g8-spc-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "f3bbc77cd34542949eb6dedea60dc41e",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t9-c-e-ms-20261119-spc-01-r1",
                  "nativeExportSha256": "f16480a8daa85f778c94fc7d229df16c35dddad805a5301a489a635450498940",
                  "pdfSha256": "7c76f8617129f115668979367b1e744947433226f2f457a25206426eed2800d9",
                  "revision": 1,
                  "sourceSha256": "54c9f3c12352bf0cde3e13126f96490c38855ef9e67021a118942b5c70197184",
                  "worksheetId": "ms-g8-spc-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T122",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "4c8e26d4b4ba4e1e8b0130b463949cb9",
                  "pb": "258b984315d646b8a8b124148d0bb339",
                  "pc": "f3bbc77cd34542949eb6dedea60dc41e"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 10,
          "title": "שורש ריבועי",
          "description": "משמעות השורש, אומדן, פישוט שורשים ופעולות בסיסיות עם שורשים.",
          "group": "solid",
          "icon": "root",
          "noamTopicId": "G8-T48",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T48",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-g8-sqr-01-r1",
              "label": "שורש ריבועי: משמעות השורש, אומדן, פעולות בסיסיות ומספרים שריבועם נתון · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "5d5734b7529b4e2189919c59e6db7fa3",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t10-a-e-ms-20261119-g8-sqr-01-r1",
                  "nativeExportSha256": "a12245ae30b41840ddd23cd999b551a12ad742ac1dbaaa953fbba4e408f4d579",
                  "pdfSha256": "996fd42594cca6b0d541a649fd93cb46828438c7c8ce4c369886e288dc1dabae",
                  "revision": 1,
                  "sourceSha256": "fd4fe5a75c4e5bc45aded3bc6e9ec09e62ba2fd95e4ce04d339d8f6c8ba8e06b",
                  "worksheetId": "ms-g8-sqr-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "471888d922744ae28c27430977f56ca3",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t10-b-e-ms-20261119-g8-sqr-01-r1",
                  "nativeExportSha256": "fee384ddb4d6f05a6982ef0333ab066df310f0e9ac39b786079d863677daf7f5",
                  "pdfSha256": "a5fadf4673ceadc9da68750b8a0baa87a0bc4cd40c4214e8ae36a6032c4aa860",
                  "revision": 1,
                  "sourceSha256": "45d8598e70a6bc9c1b144c1a793cc8bc18c504be86d46324ff2b6a69d7801f70",
                  "worksheetId": "ms-g8-sqr-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3ea6f3dc9fc341f68c73a66d15998195",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t10-c-e-ms-20261119-g8-sqr-01-r1",
                  "nativeExportSha256": "7d4426787a96fab486deb30af82cf6adedbeb43576786e55ac86944a8d9846a9",
                  "pdfSha256": "6e6af201bc43eefbdf2c9d7f74465adeff0142eccef753598be2b60ae5da8fca",
                  "revision": 1,
                  "sourceSha256": "1c7e2f6fca2fe3b24e6153c2e21953b74f6f83864aef7ca41490e5b712b34050",
                  "worksheetId": "ms-g8-sqr-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T123",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "5d5734b7529b4e2189919c59e6db7fa3",
                  "pb": "471888d922744ae28c27430977f56ca3",
                  "pc": "3ea6f3dc9fc341f68c73a66d15998195"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 11,
          "title": "פיתגורס",
          "description": "משפט פיתגורס, חישוב יתר וניצב ובדיקה אם משולש הוא ישר־זווית.",
          "group": "solid",
          "icon": "pythag",
          "noamTopicId": "G8-T49",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T49",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-pyt-01-r1",
              "label": "זוויות בין מקבילים, פיתגורס והמשפט ההפוך · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "40df0cb01a9242b08d930b6f99b0c34e",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t11-a-e-ms-20261117-pyt-01-r1",
                  "nativeExportSha256": "6bf183c7f4614f9d58ed0b122ce7fd669b954a8ce49884e0a2a2565ea926aa13",
                  "pdfSha256": "e567dbbfdbc80a84b6ceeacd757ea203535d0ad9ef33cfb313122c31f4a61484",
                  "revision": 1,
                  "sourceSha256": "b324c0c6079894f900c38c2f121a38893054598574287e78e524e0d75b619749",
                  "worksheetId": "ms-g8-pyt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "8601eb6c92d5443cbc282d779364fc12",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t11-b-e-ms-20261117-pyt-01-r1",
                  "nativeExportSha256": "d8feb0645ca2ca458460be62f7c8be6b1f7771116b1fa464173c71640fc17c8c",
                  "pdfSha256": "b620690ae52ea4355ef26b3e09200f27b038c09e8da780dfc1aded0dbe4ff328",
                  "revision": 1,
                  "sourceSha256": "9da7d333d4d4feae52a6d76aa81a23e003fd18077669eee3efa9095643663bd5",
                  "worksheetId": "ms-g8-pyt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "4f59222ee84542d6a8cb624fc773aead",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t11-c-e-ms-20261117-pyt-01-r1",
                  "nativeExportSha256": "66372bc91eb9c468021e0907dd6fc4342550ae5d5e20332fe179335e31036a3f",
                  "pdfSha256": "ecbd641564d5e497bed516f620466d73919a48fbe6b8d89ed72fc2b98833722f",
                  "revision": 1,
                  "sourceSha256": "3bef528f68e01158e25e8346f7fd069fcc33415395725384f0a295eca687a7ed",
                  "worksheetId": "ms-g8-pyt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T93",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "40df0cb01a9242b08d930b6f99b0c34e",
                  "pb": "8601eb6c92d5443cbc282d779364fc12",
                  "pc": "4f59222ee84542d6a8cb624fc773aead"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 12,
          "title": "פיתגורס מורכב",
          "description": "שילוב פיתגורס במרובעים, בגבהים ובמשולשים מורכבים ושילוב עם חישובי שטח.",
          "group": "solid",
          "icon": "pythag",
          "noamTopicId": "G8-T50",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T50",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-apy-01-r1",
              "label": "פיתגורס מורכב · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "19e9de0d5cf54f4383d43e4ef39c3881",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t12-a-e-ms-20261122-g8-apy-01-r1",
                  "nativeExportSha256": "55b47a953d8cc05716e28270ac6659c4b2f70d223288595d2e3789168ae51136",
                  "pdfSha256": "5615e512ad6bca83bc14b0a63ad0da94db20b6c83645b76ebb190fd1800912fa",
                  "revision": 1,
                  "sourceSha256": "f77596332889a6d154efe990befe287081a393e0ebb340538763374370fe68fc",
                  "worksheetId": "ms-g8-apy-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "57854f61eb994231b2f0523cca6932b9",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t12-b-e-ms-20261122-g8-apy-01-r1",
                  "nativeExportSha256": "94691d5550d9f8467c54298285cee70381a0da45a5cd85de12ebc96341221332",
                  "pdfSha256": "588e07daddc4afa1dcdac836abb3f78eb3025ff268fba293dc19c3b3715d2533",
                  "revision": 1,
                  "sourceSha256": "301257d92a0e3433b3e8be15bf4fb9d3addc7b969c37e9150ec8dfc136620308",
                  "worksheetId": "ms-g8-apy-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "5d9a0ebde21c4251a18e328ec99a9d57",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t12-c-e-ms-20261122-g8-apy-01-r1",
                  "nativeExportSha256": "40248a3ce5a839542182345584f793d6f9e7d33fc950de8c6975226fe3da799d",
                  "pdfSha256": "81202a95323115446151a4c789eea5871c7ce438367103574c0935874437801d",
                  "revision": 1,
                  "sourceSha256": "1cfc52e659c0a127c87aa651628f53079d74820e588730ab60f534f43492caf0",
                  "worksheetId": "ms-g8-apy-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T151",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "19e9de0d5cf54f4383d43e4ef39c3881",
                  "pb": "57854f61eb994231b2f0523cca6932b9",
                  "pc": "5d9a0ebde21c4251a18e328ec99a9d57"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 13,
          "title": "גליל — שטח פנים",
          "description": "פריסת הגליל, שטח המעטפת, שטח הבסיסים ושטח הפנים הכולל.",
          "group": "solid",
          "icon": "cyl",
          "noamTopicId": "G8-T52",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T52",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-cys-01-r1",
              "label": "גליל — שטח פנים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "429c7f21b58f4fb69c2725bf1b85f457",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t13-a-e-ms-20261122-g8-cys-01-r1",
                  "nativeExportSha256": "e8bac2f051c15c41b38338ed9d1cf80d935000f30276de6b2faba832306c5997",
                  "pdfSha256": "589d7a02ce5b4fd7b154b5fba7da06ecf63b39c825bd86ff6d3ef5f0dc5fc68a",
                  "revision": 1,
                  "sourceSha256": "5cef56263d9c9ce9bd268e3e6f9e580c21f025c588ccf0984533cb7858125052",
                  "worksheetId": "ms-g8-cys-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b027ceae43ed49c293835f2afa903163",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t13-b-e-ms-20261122-g8-cys-01-r1",
                  "nativeExportSha256": "db7fc02fe16dae8f700070f390c6032169b25b2d7f4a77008340c2455c9c2261",
                  "pdfSha256": "bef627d35f0cf3ff9e2ab186f25c008ded8e35cb8a5831fb11e7d36dee4dc994",
                  "revision": 1,
                  "sourceSha256": "d29b7eaf777bdeb9cbcf95dedac48ddfe8325f82e593cb5f3d76d9ab6c10228a",
                  "worksheetId": "ms-g8-cys-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "9e2448f072f74d0e908141ee4944cdf8",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t13-c-e-ms-20261122-g8-cys-01-r1",
                  "nativeExportSha256": "8d1eb01cbbd6105fdd55fc556b9df6c809d98cebb29bb75d03663245b42273ee",
                  "pdfSha256": "c4b975722af9d849c86625d9bea2555a92f05f5f452a06fadc3b36b1accee55a",
                  "revision": 1,
                  "sourceSha256": "75d8135797e6f8c1e65b04cbe0df07daf9844b4aa34dda704ba60a12259cf212",
                  "worksheetId": "ms-g8-cys-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T152",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "429c7f21b58f4fb69c2725bf1b85f457",
                  "pb": "b027ceae43ed49c293835f2afa903163",
                  "pc": "9e2448f072f74d0e908141ee4944cdf8"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 14,
          "title": "גליל — נפח",
          "description": "חישוב נפח גליל, מציאת רדיוס או גובה חסרים ובעיות יישום ומיכלים.",
          "group": "solid",
          "icon": "cyl",
          "noamTopicId": "G8-T53",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T53",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261113-cyl-r1",
              "label": "מעגל וגליל — נפח ושטח פנים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "70b137d10a3241178ca02d6c9f369742",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t14-a-e-ms-20261113-cyl-r1",
                  "nativeExportSha256": "92086004d8949ee0688d664b9b40c68a59881c9a1626fb1d9d0f82662843ed3c",
                  "pdfSha256": "553c909e73e620de5062751c6a7bc4190a4d84ce2a86bc5e748c41571aab66b2",
                  "ramzi": {
                    "canonicalSourceSha256": "6fb2c737d16dd853410df82768ea7171c56615dff0689b886d300706be707b01",
                    "hintCount": 156,
                    "itemCount": 52,
                    "manifestSha256": "859ec5cd2d432e90c330ae29eaa4d90cd50c82074e9341d7843014527b4025d8",
                    "nativeExportSha256": "92086004d8949ee0688d664b9b40c68a59881c9a1626fb1d9d0f82662843ed3c",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "92086004d8949ee0688d664b9b40c68a59881c9a1626fb1d9d0f82662843ed3c",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "ff98939fe719204ba771ce9a36a84c59e1ba79488408d239f632c3588afabba6",
                  "worksheetId": "ms-g8-cyl-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "bf67b5305ff84bb7821cf1385c950911",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t14-b-e-ms-20261113-cyl-r1",
                  "nativeExportSha256": "89e7d569c9418efd62ba6fdee28b0aba4be3f0fcb019c25dda321ddf47b4bcdc",
                  "pdfSha256": "e188f7ca77956ebd418b3fb4d2eed1930e6f04757e090b2511ca5fe8efcfef56",
                  "ramzi": {
                    "canonicalSourceSha256": "deca2d9e2087b3cb5ca6eded7044d22b890eff2af997b284b9f480c6183d54d9",
                    "hintCount": 162,
                    "itemCount": 54,
                    "manifestSha256": "7e0206032ca48b21c25c01277e618fe5421f0bfc15cc70d88b93e0816ae1c06f",
                    "nativeExportSha256": "89e7d569c9418efd62ba6fdee28b0aba4be3f0fcb019c25dda321ddf47b4bcdc",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "89e7d569c9418efd62ba6fdee28b0aba4be3f0fcb019c25dda321ddf47b4bcdc",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "87de4cd462eb9bbf1a331530d824e86f659ad4019eae2547cea5a9c613910f3c",
                  "worksheetId": "ms-g8-cyl-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "98de3d9eed564ebdaea91266b3b84cca",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t14-c-e-ms-20261113-cyl-r1",
                  "nativeExportSha256": "c18d2637caf8045f33ca26054c234ca1310f24fc2e89f0d17904f3ddf6c9ec4d",
                  "pdfSha256": "36bc7f2f00389cf11f718ff764a69d01164f277a58c915b7c1733dee2379c68b",
                  "ramzi": {
                    "canonicalSourceSha256": "3904925f8a1c591b3f7fe2e3b9c5f792c83e022fd430b770f18fa422a04d18f9",
                    "hintCount": 183,
                    "itemCount": 61,
                    "manifestSha256": "67d6a962ee1e672363f856524ba7f82b6897a5ac90b12e0a183d095dd44ba2ce",
                    "nativeExportSha256": "c18d2637caf8045f33ca26054c234ca1310f24fc2e89f0d17904f3ddf6c9ec4d",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "c18d2637caf8045f33ca26054c234ca1310f24fc2e89f0d17904f3ddf6c9ec4d",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "82f5e56a1404752387b9f28e50701450777f5536d1ba65bf52f9bbc2409d62b5",
                  "worksheetId": "ms-g8-cyl-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T84",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "70b137d10a3241178ca02d6c9f369742",
                  "pb": "bf67b5305ff84bb7821cf1385c950911",
                  "pc": "98de3d9eed564ebdaea91266b3b84cca"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 15,
          "title": "חרוט",
          "description": "מבנה החרוט, הבסיס המעגלי והקודקוד, שטח המעטפת ושטח הפנים, נפח החרוט והשוואה לגליל.",
          "group": "solid",
          "icon": "cyl",
          "noamTopicId": "G8-T54",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T54",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261113-con-r1",
              "label": "חרוט — נפח וחתך צירי · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "40a31c3a95dc42ccb6e5bee798964482",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t15-a-e-ms-20261113-con-r1",
                  "nativeExportSha256": "c47d1cbee65cdfcfe3f25147d0b45cb396e09b27dad934338476947a4a74e38e",
                  "pdfSha256": "6e24115eebe1f77bc8290bdbebc2499bf3dc618603c68d28ce96aa9e419d5f72",
                  "ramzi": {
                    "canonicalSourceSha256": "6ec9f9e6cc75bf00569b5b95e8f93d460f2a6bf3090e093bf50feab492d3acc0",
                    "hintCount": 96,
                    "itemCount": 32,
                    "manifestSha256": "f2acd2c027f6308a914f683b65263bbbbb42ef3751926ab76a973859e35144c9",
                    "nativeExportSha256": "c47d1cbee65cdfcfe3f25147d0b45cb396e09b27dad934338476947a4a74e38e",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "c47d1cbee65cdfcfe3f25147d0b45cb396e09b27dad934338476947a4a74e38e",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "b61f645fd51b7885e00640cd7f274c7c3bd091e6fe338222fa5a7945707456bf",
                  "worksheetId": "ms-g8-con-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "6f8b8cb06307457d8441232220d39e82",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t15-b-e-ms-20261113-con-r1",
                  "nativeExportSha256": "dfa33744e8032f5b132b33a41de6d33dcdb34ac93f3265f7070cef5be13189ac",
                  "pdfSha256": "e014386cb6b7867e4fdcd3ea3b284c24e0b49d28b7bbb30ceff3f76f631a159a",
                  "ramzi": {
                    "canonicalSourceSha256": "1a07cd20f3abb693a762711ec3a8e2211ff8a70cfb4d6f02f744e83fc3c2e23b",
                    "hintCount": 96,
                    "itemCount": 32,
                    "manifestSha256": "7585d2ca8d271577e423daea80b1c7ff57c414606f54e4ed59d3d3aa08c64581",
                    "nativeExportSha256": "dfa33744e8032f5b132b33a41de6d33dcdb34ac93f3265f7070cef5be13189ac",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "dfa33744e8032f5b132b33a41de6d33dcdb34ac93f3265f7070cef5be13189ac",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "3c05eb3af9ed00aaa43e279628503e4e8cb1eb6d6e6759bb668e80e94757014a",
                  "worksheetId": "ms-g8-con-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "1cc31e126fe547d79d900ca9cc2cfe3a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t15-c-e-ms-20261113-con-r1",
                  "nativeExportSha256": "75594e72abe8152cf2c82d6bc2d6028b3660a8ae9cbdc9107a7c8c744f49d72e",
                  "pdfSha256": "9bcf7d2f94c22a2aac67af91882e47fa60f921700e6a3c9ebbdfebc5b62cea77",
                  "ramzi": {
                    "canonicalSourceSha256": "d49ece18033ee21c2b167fd48c200755b0d96405e7445b92dc75f508e8c9d4b0",
                    "hintCount": 96,
                    "itemCount": 32,
                    "manifestSha256": "52aa255c9afb5ab63bc95922af4be4eafe6374fc9ea336af637dab4f220a2919",
                    "nativeExportSha256": "75594e72abe8152cf2c82d6bc2d6028b3660a8ae9cbdc9107a7c8c744f49d72e",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "75594e72abe8152cf2c82d6bc2d6028b3660a8ae9cbdc9107a7c8c744f49d72e",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "0c3b2150c11a02b20b68123ff4cc07c2d7e3f821f8c36fec9a8e3fb1d581aafa",
                  "worksheetId": "ms-g8-con-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T87",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "40a31c3a95dc42ccb6e5bee798964482",
                  "pb": "6f8b8cb06307457d8441232220d39e82",
                  "pc": "1cc31e126fe547d79d900ca9cc2cfe3a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 67,
          "title": "סטטיסטיקה: איסוף מידע, קריאת מידע, שכיחות ושכיחות יחסית",
          "description": "איסוף מידע בסקר, קריאת דיאגרמות עמודות, קו, תמונות ועוגה, טבלת שכיחות ושכיחות יחסית בשבר ובאחוזים.",
          "group": "data",
          "icon": "bars",
          "noamTopicId": "G8-T67",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T67",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-g8-dat-01-r1",
              "label": "ארגון מידע, שכיחות יחסית, טווח ומדדי מרכז · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "23c731fa942843519f2cfc1232e3d503",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t67-a-e-ms-20261118-g8-dat-01-r1",
                  "nativeExportSha256": "b81f50870f1131bbd7971664fac81f5882e1acf163000851804a2eef22ce0d0a",
                  "pdfSha256": "c44668dc4e00b7076b10c097a15ef75c23f9d98e41b15c1ebdc343dea67cb788",
                  "revision": 1,
                  "sourceSha256": "beac4b340b1ff58002711284219f3024476a157543f5bfbf14a7ebabe0238337",
                  "worksheetId": "ms-g8-dat-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b4226383875b4715b7a38203c2ab479a",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t67-b-e-ms-20261118-g8-dat-01-r1",
                  "nativeExportSha256": "749dde264d9b9459337564e922f19e1837fd2d0dce2acedfbe18ef5459239eaa",
                  "pdfSha256": "43debd9c31c47f20e8e218582e8969e645de6f785673267ebd60367bf2b2b35e",
                  "revision": 1,
                  "sourceSha256": "fba1f88a4c2d78832f8f28a99af84a3dac0e7e0459af0e5ec54be61cd6e6c5f2",
                  "worksheetId": "ms-g8-dat-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "e416913b10484b6289d5479818749755",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t67-c-e-ms-20261118-g8-dat-01-r1",
                  "nativeExportSha256": "01e3380bbb2a5cc6e95654c1e34c1d6ac96071d799e8a05d1e9bb0a36c9a83a4",
                  "pdfSha256": "d1d959c3d719c425b714b1d587ca7333f6dc47d6c0a7e731dcc7475d9376d46d",
                  "revision": 1,
                  "sourceSha256": "8fdea6b3cc68d0f9592fe8149b993b95c7988a46f6533ae1680a4d1c1ae179fc",
                  "worksheetId": "ms-g8-dat-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T96",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "23c731fa942843519f2cfc1232e3d503",
                  "pb": "b4226383875b4715b7a38203c2ab479a",
                  "pc": "e416913b10484b6289d5479818749755"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 16,
          "title": "ארגון נתונים",
          "description": "טבלאות שכיחות, קיבוץ נתונים לקבוצות, שכיחות יחסית וקריאת טבלאות.",
          "group": "data",
          "icon": "table",
          "noamTopicId": "G8-T28",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T28",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-org-01-r1",
              "label": "ארגון נתונים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c936ea84fc574bafaf20ab02dd6da1d8",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t16-a-e-ms-20261122-g8-org-01-r1",
                  "nativeExportSha256": "7f06cca81ad009b539c53f4f418aaaf93152be684fa0b5b9c05001055baadf22",
                  "pdfSha256": "67c60879bb81c1d09e4d82eaa186dae09826dc26e1e233957c1d75bed91d2b08",
                  "revision": 1,
                  "sourceSha256": "d0580debbe74d5899ed97138b0118759c28f8ed2a6b21bf97a52ae05491bfeaf",
                  "worksheetId": "ms-g8-org-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "813d36779ee14cc4a6b91124563dc587",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t16-b-e-ms-20261122-g8-org-01-r1",
                  "nativeExportSha256": "b690c7f886159bcf87415769bd5646e0aae66ac02e6fc8594c088633ad65e00b",
                  "pdfSha256": "a3624ab6e4108252b0d998719da26412085fafadfacd74c87b46e6e66c7ebd67",
                  "revision": 1,
                  "sourceSha256": "cd87f7f2ddd4d8bab0c3163ef20c047194a3cb408122adae045ccdff84503a65",
                  "worksheetId": "ms-g8-org-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "ceda1450d8f04553a0dc355671368639",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t16-c-e-ms-20261122-g8-org-01-r1",
                  "nativeExportSha256": "ad1426700fa6354a7ff595fb5bd358de671d0c3df772521fd365a45e97c257f9",
                  "pdfSha256": "eab1195cbd5c8b658b64cd371ac6989b3d5b43ec61aa8cedb849f50e501379fc",
                  "revision": 1,
                  "sourceSha256": "089df886e6902f4e9cefd3d4cd4ca410fa32d838aeeb522525b6727b31b29a83",
                  "worksheetId": "ms-g8-org-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T144",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c936ea84fc574bafaf20ab02dd6da1d8",
                  "pb": "813d36779ee14cc4a6b91124563dc587",
                  "pc": "ceda1450d8f04553a0dc355671368639"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 17,
          "title": "עמודות ופיקטוגרמות",
          "description": "בניית דיאגרמת עמודות ופיקטוגרמה, קריאתן והשוואה בין קבוצות נתונים.",
          "group": "data",
          "icon": "bars",
          "noamTopicId": "G8-T29",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T29",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-bar-01-r1",
              "label": "עמודות ופיקטוגרמות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "efe7ff1bc725471391f63ef697d0a0b2",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t17-a-e-ms-20261122-g8-bar-01-r1",
                  "nativeExportSha256": "eaf31017cc5aea9548e0302239f662c2b23ef3308d02bae454accb701db985fb",
                  "pdfSha256": "335ece582cc71b74366448b7a10e422f1bc0709c084f171b222b8b95d20edc92",
                  "revision": 1,
                  "sourceSha256": "6a02b53d1ae58fe695ce284be0f25b3d7f9758ab9e79b033bed35cf9121f3e74",
                  "worksheetId": "ms-g8-bar-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "eeae97a763c6454b9a172918ad4b3214",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t17-b-e-ms-20261122-g8-bar-01-r1",
                  "nativeExportSha256": "f929474ac2d4dcd5920f036dfdfb9f7e56804bda62632d4ac82212d0f272c3d3",
                  "pdfSha256": "e6d31007c772427fc1c020c6a518740779654c13c7b66bb15343de4c5cecf981",
                  "revision": 1,
                  "sourceSha256": "b81941ad884228e0509c94a38f852c04c91120f023f288caa3e684c58ab7ee23",
                  "worksheetId": "ms-g8-bar-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "0b42e23a777848d5a1ea0f4e1e50a41d",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t17-c-e-ms-20261122-g8-bar-01-r1",
                  "nativeExportSha256": "dfe3e3046078305d6f4ede197dde81ebd253d00622259839995e3e4c6706605e",
                  "pdfSha256": "2e68f018065d8e23ee848ad75691837085535a0ec408cec74e68d44fbe90a9c9",
                  "revision": 1,
                  "sourceSha256": "1b4c066cc57f4c13225827359f3c0caf86f14915656540aacf9c3a5a24615b98",
                  "worksheetId": "ms-g8-bar-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T145",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "efe7ff1bc725471391f63ef697d0a0b2",
                  "pb": "eeae97a763c6454b9a172918ad4b3214",
                  "pc": "0b42e23a777848d5a1ea0f4e1e50a41d"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 18,
          "title": "דיאגרמת עוגה",
          "description": "חישוב זוויות המגזרים ואחוזים, בניית עוגה מתוך טבלה וקריאת נתונים ממנה.",
          "group": "data",
          "icon": "pie",
          "noamTopicId": "G8-T30",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T30",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-dat-03-r1",
              "label": "שכיחות יחסית ודיאגרמת עיגול, מיון נתונים, ומדדי מרכז כשמשנים את הנתונים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b9b1db69377a4d88a09b5e007e437313",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t18-a-e-ms-20261118-dat-03-r1",
                  "nativeExportSha256": "78a4ed46a966b68286d94228384c749c9bc13a443991a32f88ef19baa2d08225",
                  "pdfSha256": "b635f115b0189e87daac2c0a65de609502761484631c2e7ed0c404fdec008edf",
                  "revision": 1,
                  "sourceSha256": "9782abae8b0117beacfdb79c53dc0662e934ffcb345e81818b1cfd17fcb1221c",
                  "worksheetId": "ms-g8-dat-03-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b13b23c998974e40b7d96b3234f71483",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t18-b-e-ms-20261118-dat-03-r1",
                  "nativeExportSha256": "4b3b37ddcaa4e2af558f9a19b3b4795983909cae8fe826fe86e590d2a89f8548",
                  "pdfSha256": "87a44db33f9ad824b5133605479857cb4306b0c1e310e93a7e7e8f7bd86e07aa",
                  "revision": 1,
                  "sourceSha256": "c397c83d7b2d48b06ac82d6877285f6190973287dddbd646439631082509724c",
                  "worksheetId": "ms-g8-dat-03-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "ef663c26e72041ee97d905cc8d57d83d",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t18-c-e-ms-20261118-dat-03-r1",
                  "nativeExportSha256": "439f045021e32642157f6259f4ea851c01321271538fdd3396b8ba693a686adc",
                  "pdfSha256": "684a8aaad470489019bd01eb2bc30aee724804b922cfc6a0a8e0c002d317e4fd",
                  "revision": 1,
                  "sourceSha256": "7b703e2b8911d0623664c32e2da670b04979197934b21c4947a4638473082883",
                  "worksheetId": "ms-g8-dat-03-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T103",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b9b1db69377a4d88a09b5e007e437313",
                  "pb": "b13b23c998974e40b7d96b3234f71483",
                  "pc": "ef663c26e72041ee97d905cc8d57d83d"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 19,
          "title": "מושג הפונקציה",
          "description": "משתנה תלוי ובלתי תלוי, התאמה חד־ערכית, זיהוי פונקציה ושאינה פונקציה.",
          "group": "fun",
          "icon": "machine",
          "noamTopicId": "G8-T11",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T11",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-fcn-01-r1",
              "label": "מושג הפונקציה: משתנה תלוי ובלתי תלוי והתאמה חד־ערכית · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "9d5f7c0bb9304c058786dfd028703bdc",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t19-a-e-ms-20261119-fcn-01-r1",
                  "nativeExportSha256": "8a9f5646ecab68f93a0406985727cbd339be7cac829bde09e14699147069083f",
                  "pdfSha256": "206112c00ccbc5a4065d270027dec26da7f954faefba0dfea07da13ea47ea055",
                  "revision": 1,
                  "sourceSha256": "25d145daf64a8bf58727391472c22cac63599a804506bb459d85404b62a8bbf4",
                  "worksheetId": "ms-g8-fcn-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "1f9ada791ad84cac9647921e03314f56",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t19-b-e-ms-20261119-fcn-01-r1",
                  "nativeExportSha256": "a3a31234faffc963fefa4f5a32e92d94a0fa1cc8110bb24c535bc29719b179c7",
                  "pdfSha256": "b7194e69392e26b5cbbb1ad98f92c65f41f64fb2ee51a2cfe30ee9d55df72049",
                  "revision": 1,
                  "sourceSha256": "66c5025c93e5a7db39f080757b45ccb9d23739dcaedf90392ca604d1a4b80ee9",
                  "worksheetId": "ms-g8-fcn-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "1d08e6ab67f84475b75b165d6b001098",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t19-c-e-ms-20261119-fcn-01-r1",
                  "nativeExportSha256": "6caca40ba0e793a94ab52025de076a6a8e786293bd679c5ae820b9d6444f96c8",
                  "pdfSha256": "303a6f0fe4779cf508ab2201898f2a20cee737d2a2af7d8d41b92a680a7a3e5a",
                  "revision": 1,
                  "sourceSha256": "0dc450a6fa265957913ec195c004dbd3b7abb17c7f8d72afcaa18d8608c51c3f",
                  "worksheetId": "ms-g8-fcn-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T124",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "9d5f7c0bb9304c058786dfd028703bdc",
                  "pb": "1f9ada791ad84cac9647921e03314f56",
                  "pc": "1d08e6ab67f84475b75b165d6b001098"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 20,
          "title": "סימון פונקציה",
          "description": "הסימון f(x), חישוב ערך הפונקציה, מציאת מקור לפי תמונה וקריאת ערכים מגרף.",
          "group": "fun",
          "icon": "braces",
          "noamTopicId": "G8-T16",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T16",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-fnt-01-r1",
              "label": "סימון פונקציה: חישוב ערך הפונקציה, מציאת קלט לפי פלט וקריאת ערכים מגרף · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ee71facd8acc4906870339ad17786217",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t20-a-e-ms-20261119-fnt-01-r1",
                  "nativeExportSha256": "c7ca78d69052933972f513a043a15a07c82c1fafcfde1c392d95114fdb740736",
                  "pdfSha256": "d196d21b3bbb99ba4718cb371771ef27c7079e40016fd732ff7121d9d8e1919f",
                  "revision": 1,
                  "sourceSha256": "03e35b22cce1316f39b9577c0e7d0bcef52f4f63e4385350c9e8df2c5b9c86d3",
                  "worksheetId": "ms-g8-fnt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "d39496f7752440e9b58ddb3465e3db2d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t20-b-e-ms-20261119-fnt-01-r1",
                  "nativeExportSha256": "56062d28feff8920145ec7c77b9a786e7373827f022844bfec9d2d1b74d32fed",
                  "pdfSha256": "a65b55eb41005b897c7d2a660856dc415a61cf1127a8724fa6769842f5df8459",
                  "revision": 1,
                  "sourceSha256": "d57dd28a2e4e370cd4cb9d624afbfd9a7f111a4f532577ae78cd959162323a4e",
                  "worksheetId": "ms-g8-fnt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "151f734aa99443b9964a25079cebd3de",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t20-c-e-ms-20261119-fnt-01-r1",
                  "nativeExportSha256": "bc5ab07e46d4ccc972891fe4c93e88e74e427de73270e2c52f900c3c922e9ef4",
                  "pdfSha256": "2cc065831248f0ef089f651e35fb4ab54d7efab0c5972311c3f5273151d5d6f0",
                  "revision": 1,
                  "sourceSha256": "d4f60dc233b25a7881af6662b9e755d88c2c7f913ae13c4645b889e3f3318ebb",
                  "worksheetId": "ms-g8-fnt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T125",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ee71facd8acc4906870339ad17786217",
                  "pb": "d39496f7752440e9b58ddb3465e3db2d",
                  "pc": "151f734aa99443b9964a25079cebd3de"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 21,
          "title": "מעבר בין ייצוגים",
          "description": "תיאור מילולי, טבלה, גרף ונוסחה — מעבר בין ארבעת הייצוגים והתאמה ביניהם.",
          "group": "fun",
          "icon": "cycle",
          "noamTopicId": "G8-T12",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T12",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-fnc-01-r1",
              "label": "מושג הפונקציה, ייצוגיה ותחומי עלייה וירידה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "e3f8f303adc34e16a148529378f16122",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t21-a-e-ms-20261117-fnc-01-r1",
                  "nativeExportSha256": "f31830920ab9979299701fd3e57f2507af97a087182180ccdefef7d4a7048627",
                  "pdfSha256": "fc36863110cb86ec4767daa59621dc1b6f335605a5e7e59acf035f4acf6d8bfa",
                  "revision": 1,
                  "sourceSha256": "76c674a40bb88b9a0b5219f89cf08cf03cffb8641388a036b00088c479b2cfa5",
                  "worksheetId": "ms-g8-fnc-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "d0ac8a2c97c24d9e8677a585a9834dcb",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t21-b-e-ms-20261117-fnc-01-r1",
                  "nativeExportSha256": "009163c727f1d2518055c1120473f1d2aeb1946a0c1c746ae0b4c595ad6ef055",
                  "pdfSha256": "4cb62f14efc061bfc391d01adef7b8f8b5a9cc84c2237b144ba73c5a6ffadfb8",
                  "revision": 1,
                  "sourceSha256": "81c7055556e5080091498ea467eec8d124b0022b09306fd1de73c29d584e1616",
                  "worksheetId": "ms-g8-fnc-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "11658ff1c4e0449a88c7b559bb4170b5",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t21-c-e-ms-20261117-fnc-01-r1",
                  "nativeExportSha256": "e8c46f124879c78a05a60bc129eb4841e8464befb8bafb99042365dcebe8e8d2",
                  "pdfSha256": "bd4b2995b5ef918af24385abce7141b30373e07593637d6aec72f5282ffb8ddd",
                  "revision": 1,
                  "sourceSha256": "49e592cce240abbd483098f787d5bcefd77a6f8b3024c3d70ff83920d8cacf83",
                  "worksheetId": "ms-g8-fnc-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T95",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "e3f8f303adc34e16a148529378f16122",
                  "pb": "d0ac8a2c97c24d9e8677a585a9834dcb",
                  "pc": "11658ff1c4e0449a88c7b559bb4170b5"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-fnc-02-r1",
              "label": "מושג הפונקציה בהקשר: משתנה תלוי ובלתי תלוי ותחום הגדרה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c68a15204c974103add3c8b6b41bfa06",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t21-a-e-ms-20261118-fnc-02-r1",
                  "nativeExportSha256": "a08c491422ff882babf95d71559fcc584aa9afdae19eb3295b4fab281916731c",
                  "pdfSha256": "ff22104f75d7bbcaaa140703d1750235beb370d8d2444093c10a9fb6fc788751",
                  "revision": 1,
                  "sourceSha256": "ea14ea3da2ce68caf1ce3315e5c0cfc49b0b1afe9c4d5df62f32076bb9fda3cd",
                  "worksheetId": "ms-g8-fnc-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "7617adc56ccd48efabbebad045016e0a",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t21-b-e-ms-20261118-fnc-02-r1",
                  "nativeExportSha256": "2acc9f5861c38c5d146b81ae29daa85e6b20ea6fa8f6c356a9a69b2a3c1d4d84",
                  "pdfSha256": "1666ba5bd001d59b08cf09551c530432a752a9038e4b74daf87d6786248965a6",
                  "revision": 1,
                  "sourceSha256": "3a3955c1d04cf015d70212e48c444897c67bfcfa8d067d6e7b7e9e427b9425ab",
                  "worksheetId": "ms-g8-fnc-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "669ac31129a74be39da12df5ebc0e083",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t21-c-e-ms-20261118-fnc-02-r1",
                  "nativeExportSha256": "ba3255576f3885c71f7221d4157422678b22e3553b3b0a166fcde022bc1218b5",
                  "pdfSha256": "dcd47ff0d102a9e9557a01f9f3530c1a3c4ae541d8667a4fbc1f6539a6b552bb",
                  "revision": 1,
                  "sourceSha256": "ca57a765aef27eefd853f0093b42fb11a3b28e31088e2bae4bb7be357f026150",
                  "worksheetId": "ms-g8-fnc-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T102",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c68a15204c974103add3c8b6b41bfa06",
                  "pb": "7617adc56ccd48efabbebad045016e0a",
                  "pc": "669ac31129a74be39da12df5ebc0e083"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 22,
          "title": "טווח הנתונים",
          "description": "חישוב הטווח, זיהוי ערכים קיצוניים ומשמעות הפיזור בהשוואה בין קבוצות.",
          "group": "data",
          "icon": "range",
          "noamTopicId": "G8-T31",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T31",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-rng-01-r1",
              "label": "טווח הנתונים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3ad85cf64fdd4cf3a52d0ff682b9b92d",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t22-a-e-ms-20261122-g8-rng-01-r1",
                  "nativeExportSha256": "fa8cc03c9360e91a51eb015a1a285c06af6e2ad66c277df30781b39a4bb3c1de",
                  "pdfSha256": "7a724c02179bd930ef85c5fb4137a9cd209749be4a3e0dfa891536e7caf39e99",
                  "revision": 1,
                  "sourceSha256": "43adc41b10bc5835955032303b42df4e4fb7450fcd4e3dd7623d4fa0cc085847",
                  "worksheetId": "ms-g8-rng-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "e4eaa7f75aa94fe7ba04b445dfecddfd",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t22-b-e-ms-20261122-g8-rng-01-r1",
                  "nativeExportSha256": "a8ce535b55bed29a0f0558076b7da8caba42523e076b98deb5e0c4961982c9cf",
                  "pdfSha256": "dd84456c76afb5886a43308ba0913568222527a89c3ec7c2d238ee6c95d4ab06",
                  "revision": 1,
                  "sourceSha256": "2c5bf7cb2fd3214046edfd297f8c9153a0149ddd99616c82f7778b5d363d6e30",
                  "worksheetId": "ms-g8-rng-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "09941ce9211042c2876b3ab3184ce5aa",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t22-c-e-ms-20261122-g8-rng-01-r1",
                  "nativeExportSha256": "1530fc11b32231a66937043c9b5d3cd98c6808d7766dc0c20bdec086afecccb2",
                  "pdfSha256": "688f321f90a31c42dfeb052f8553073179867975de6173a88729110c7f46fd54",
                  "revision": 1,
                  "sourceSha256": "7432f7827a79d77f4a0cebff8a94ecfabf029bfbc87a5da4db55f663f88112e2",
                  "worksheetId": "ms-g8-rng-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T142",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3ad85cf64fdd4cf3a52d0ff682b9b92d",
                  "pb": "e4eaa7f75aa94fe7ba04b445dfecddfd",
                  "pc": "09941ce9211042c2876b3ab3184ce5aa"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 23,
          "title": "הממוצע",
          "description": "חישוב ממוצע, ממוצע משוקלל, מציאת נתון חסר והשפעת שינוי נתון על הממוצע.",
          "group": "data",
          "icon": "avg",
          "noamTopicId": "G8-T32",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T32",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-mea-01-r1",
              "label": "הממוצע · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3f058198a2594edf8e033356bbed21ee",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t23-a-e-ms-20261122-g8-mea-01-r1",
                  "nativeExportSha256": "c28291bd21ef256e2f128184ccb5d6d6ee3696e3055c74474d33ffb1693684e2",
                  "pdfSha256": "73e1bbf63d4434ce7e30032a0b545aeaff0e1d3a88bd1029eec58536422c6b2c",
                  "revision": 1,
                  "sourceSha256": "a58f6c79999935437d8a06fd7c8630a4593132d6406d018e587edf8bb0fcb77d",
                  "worksheetId": "ms-g8-mea-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "81f9e783b0a94abbbdf82cb575e3c49d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t23-b-e-ms-20261122-g8-mea-01-r1",
                  "nativeExportSha256": "a5ae1751b1fcbd5bccdcca7156c9d6c1c89e056357c31582052a468500e289d0",
                  "pdfSha256": "0a0c3a0360145a0c8c8c579d002569df4c65a3124632d14a50fd9e412b6260b0",
                  "revision": 1,
                  "sourceSha256": "d9ffe9dc201dab78ada9433e06c774b11aff027e0ad219df92eb42a0bfc535d4",
                  "worksheetId": "ms-g8-mea-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "00aa512786224afaacd88caabc3bbe60",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t23-c-e-ms-20261122-g8-mea-01-r1",
                  "nativeExportSha256": "3f0a1de68e8bc4a24da834c1b73908d532d5f583af1aa2f9d7da6560e81111e6",
                  "pdfSha256": "2b2fb90808056258dd64c5016dcab7207305657a3d87b23c4051ad5ece6f1fc2",
                  "revision": 1,
                  "sourceSha256": "e79e6a39edb0f54b344ed66205e6f30b8a5fd20187928a897b7efeca2620c5ed",
                  "worksheetId": "ms-g8-mea-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T140",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3f058198a2594edf8e033356bbed21ee",
                  "pb": "81f9e783b0a94abbbdf82cb575e3c49d",
                  "pc": "00aa512786224afaacd88caabc3bbe60"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 24,
          "title": "החציון",
          "description": "מציאת החציון במספר זוגי ואי־זוגי של נתונים והשוואה בינו לבין הממוצע.",
          "group": "data",
          "icon": "median",
          "noamTopicId": "G8-T33",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T33",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-mdn-01-r1",
              "label": "החציון · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "7367f83dbb374ee290c237741e063ef8",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t24-a-e-ms-20261122-g8-mdn-01-r1",
                  "nativeExportSha256": "926b4087317786527692552913c2a0aadbbbdfa66c1cbccca8dfc91cc7775264",
                  "pdfSha256": "bec0dbb5c2e8a90bc82eda52f935cc63cae7a16cd9e6a5d71b3729cb3ac6fc6e",
                  "revision": 1,
                  "sourceSha256": "5bb1cb9bf1a9311153daba805c70f7f085fe23669b72d8606f0706489f8297b0",
                  "worksheetId": "ms-g8-mdn-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f42aa4939a9f4f48a22efe047a09f716",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t24-b-e-ms-20261122-g8-mdn-01-r1",
                  "nativeExportSha256": "e99a4d64895f625e641984ee03db22d6df2d02210dc7a8a1de3c22e8bb1b09a4",
                  "pdfSha256": "46037b607e16d4558175c0676cd848b596406ffaf5275faf4ed2b991651709e5",
                  "revision": 1,
                  "sourceSha256": "52066e53b1020bde413b7ddf77604e47f8f9ab767d6d8517bb20c8c74b87fb91",
                  "worksheetId": "ms-g8-mdn-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "67bd4be43e1949a9870887338112c02f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t24-c-e-ms-20261122-g8-mdn-01-r1",
                  "nativeExportSha256": "8db05b807d22bd038dec78de0f220c17284d9e4d09f0551718d73c0d26e8d3c1",
                  "pdfSha256": "f7eba1c8ca92d2c5cfeff4b5020d165dea3d3260161b69cb29d81eaedd33d95b",
                  "revision": 1,
                  "sourceSha256": "d669a3cbf557b6db4c05a5ca93958fcc99c483834e4945061ce1e71e4f66346d",
                  "worksheetId": "ms-g8-mdn-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T141",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "7367f83dbb374ee290c237741e063ef8",
                  "pb": "f42aa4939a9f4f48a22efe047a09f716",
                  "pc": "67bd4be43e1949a9870887338112c02f"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 25,
          "title": "בחירת מדד",
          "description": "מתי מתאים ממוצע, מתי חציון ומתי שכיח — נימוק הבחירה לפי סוג הנתונים.",
          "group": "data",
          "icon": "checklist",
          "noamTopicId": "G8-T34",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T34",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-cmc-01-r1",
              "label": "בחירת מדד · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3a9a63e89d10455c83e5d2661bdc1fd6",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t25-a-e-ms-20261122-g8-cmc-01-r1",
                  "nativeExportSha256": "d033cffa7ccf577d6462ae87a7d9e2203765c4504ac3decd2f6a8e83fe3ec95d",
                  "pdfSha256": "81ee0bb659771737dc342c6f320e4dfd556a0e69c3ddb93fd03ef1230429e129",
                  "revision": 1,
                  "sourceSha256": "1be5597c8d0e33129d24622f40e86a40ff711c1ae8c36017595d12292f7f2886",
                  "worksheetId": "ms-g8-cmc-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "57a2ed3ce4184c659077b833ff1b6991",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t25-b-e-ms-20261122-g8-cmc-01-r1",
                  "nativeExportSha256": "a26ea476272765244d0a11b67e131de502b037c62fe40e9dc4cb5451ddfaf3cc",
                  "pdfSha256": "442331aca8fbe5b5df3d6937ca7bcffdd1ffac199925ca1993df2b87be79794c",
                  "revision": 1,
                  "sourceSha256": "aae0b8bab6704b9536792d7a8f3e2a5a59ab50327d05180bf95866cd72dc4d24",
                  "worksheetId": "ms-g8-cmc-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "88e30ce2b75c4371831fb4ad0356dc5d",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t25-c-e-ms-20261122-g8-cmc-01-r1",
                  "nativeExportSha256": "779296991803d79f7e8bf99366c9986155768f985b7c0fb54c25c8b440335c3d",
                  "pdfSha256": "525cd964c0a591f1bc015764e45bf725ce5a4ce770ccfe8f628c97f6fd7c59bf",
                  "revision": 1,
                  "sourceSha256": "bd4577fea3d7c195027453f64751905c11bcfab813fc3e71c13e8327234bb21b",
                  "worksheetId": "ms-g8-cmc-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T143",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3a9a63e89d10455c83e5d2661bdc1fd6",
                  "pb": "57a2ed3ce4184c659077b833ff1b6991",
                  "pc": "88e30ce2b75c4371831fb4ad0356dc5d"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 26,
          "title": "אוריינות וביקורת ייצוג",
          "description": "קריאה ביקורתית של גרפים וטבלאות, זיהוי ייצוגים מטעים וניסוח מסקנות מבוססות.",
          "group": "synth",
          "icon": "magnify",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T35",
            "aiHintShown": false,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-dlt-01-r1",
              "label": "אוריינות וביקורת ייצוג · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "37687cec0bbe47cbba8dffa2db6ee0f5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t26-a-e-ms-20261122-g8-dlt-01-r1",
                  "nativeExportSha256": "d9e5d14bb86def0d37923367373f23a9f8dfc7c3d127910d13936f498acecdd2",
                  "pdfSha256": "dd93ee1e54c038580d340467b563a5e59d3dc8ff691aeedb1cff887eb9de382e",
                  "revision": 1,
                  "sourceSha256": "b83f373a54cbc729927fa69a58ffc844701c8550816b519d6562c110dcb46ac5",
                  "worksheetId": "ms-g8-dlt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "ac02143e0fe044528266fa562176108c",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t26-b-e-ms-20261122-g8-dlt-01-r1",
                  "nativeExportSha256": "d2d9f9e2554af134f6c8986dacba4a38593b075a01602ed6d07038a21743b271",
                  "pdfSha256": "475cba1904128ba2b2207c84e2754ea7e143eae8e7a58376e007b6a15c812921",
                  "revision": 1,
                  "sourceSha256": "21099990434ac84a05499e7d712b3b7fd7a8a8ffb038c5f96490b1ea4b96bbb5",
                  "worksheetId": "ms-g8-dlt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "cb726b69fc6e421786d2747dd0ce230d",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t26-c-e-ms-20261122-g8-dlt-01-r1",
                  "nativeExportSha256": "a801a2f21a614891732a3704ed2f9d6c811c159f567a511d7494f6dc0f7fe261",
                  "pdfSha256": "35cc05aa91d0be30ce5e1a91bdf21b6b7c1b2e76baa2fa3a3122b1b35b541574",
                  "revision": 1,
                  "sourceSha256": "c8ed8005932cc0a7ba60dd6ff3b6632911238e91e06c938dca4ab4448b35de0a",
                  "worksheetId": "ms-g8-dlt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T146",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "37687cec0bbe47cbba8dffa2db6ee0f5",
                  "pb": "ac02143e0fe044528266fa562176108c",
                  "pc": "cb726b69fc6e421786d2747dd0ce230d"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 27,
          "title": "קצב השתנות",
          "description": "שינוי קבוע מול משתנה, חישוב קצב מתוך טבלה ומתוך גרף ומשמעותו בהקשר.",
          "group": "fun",
          "icon": "steps",
          "noamTopicId": "G8-T13",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T13",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-roc-01-r1",
              "label": "קצב השתנות: שינוי אחיד ולא אחיד, חישוב הקצב מטבלה ומגרף ומשמעותו בהקשר · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ad5170003410480b98489ff7967a3f92",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t27-a-e-ms-20261119-roc-01-r1",
                  "nativeExportSha256": "c655a8ae1eb5c53c73610742a811a493bd22003131c577d8a431340df083db75",
                  "pdfSha256": "1a12e3cb37e5da10163891ba81b18c7926fad94f44df537bbe6b266452976eb1",
                  "revision": 1,
                  "sourceSha256": "55a08cb7104c2b5610f74c2fcacd3da2241822e61264bcf986e5e5742498b03a",
                  "worksheetId": "ms-g8-roc-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "9b597d180a3745bbb929cdfba06c4557",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t27-b-e-ms-20261119-roc-01-r1",
                  "nativeExportSha256": "faa051f1c614d65b64a753df9d5f474e197f2d1d5dc4af3999cf6f00958a7813",
                  "pdfSha256": "37f3829035f4188596dd7786e3b4463ce414009497d8ed00e09790ac365b0ff6",
                  "revision": 1,
                  "sourceSha256": "c3dbed44ed5b72de757120fc99aa75da6c190b3c68d8886c7dfb08083afd0d15",
                  "worksheetId": "ms-g8-roc-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "314fb7586ab34ae6a3923279434104cd",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t27-c-e-ms-20261119-roc-01-r1",
                  "nativeExportSha256": "20cf01fa58ff8cf17904fc72c9554c8e8e67363b28ca6c1b7be3cbaed5af0808",
                  "pdfSha256": "9366f221748a874f8683931180e100b9ca86bdfc2d23b2b5ae1f8439e85eb1de",
                  "revision": 1,
                  "sourceSha256": "0f845dc71ac884f3d2ecfd62057fc8555ebe337db8ce2fe8062fee65bab30063",
                  "worksheetId": "ms-g8-roc-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T126",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ad5170003410480b98489ff7967a3f92",
                  "pb": "9b597d180a3745bbb929cdfba06c4557",
                  "pc": "314fb7586ab34ae6a3923279434104cd"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 28,
          "title": "שיפוע וישר y=mx",
          "description": "משמעות השיפוע, ישר העובר בראשית הצירים, שיפוע חיובי ושלילי ופרופורציה ישרה.",
          "group": "fun",
          "icon": "slope",
          "noamTopicId": "G8-T14",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T14",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-slo-01-r1",
              "label": "שיפוע של ישר וישר העובר בראשית הצירים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "a4530cc5013a48ddace0448e2006bc15",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t28-a-e-ms-20261119-slo-01-r1",
                  "nativeExportSha256": "b857dcd6f40c3ff035f547e193238c80f4a2e050637f44898dba8a656d320c15",
                  "pdfSha256": "337ee2a7367cdbb6df608f5f98f8dc06db8ca1b8449d050dc1e349cb186841f4",
                  "revision": 1,
                  "sourceSha256": "63c84989fc45c0e6263ef6eb2b2c60489539567fbe9e842af48e64df79a6fd80",
                  "worksheetId": "ms-g8-slo-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "6290d714f59943bfbfa4bb66afe7d110",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t28-b-e-ms-20261119-slo-01-r1",
                  "nativeExportSha256": "bad2d167c4f521fab929e7db77aa9628163cc5bf55cceb81eb34eaca26cd0f9b",
                  "pdfSha256": "891fa72acd0df86b170706dc8038c07a58b6b189aa34f6cefb3353869a6dfd49",
                  "revision": 1,
                  "sourceSha256": "b31bac4cfccc2b78c7a3e6200efc3525e022926faf3556581c7774e6a6f80da9",
                  "worksheetId": "ms-g8-slo-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c36c8fd8c3a64b958dd217f25b3854d0",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t28-c-e-ms-20261119-slo-01-r1",
                  "nativeExportSha256": "2e39c4a3bbc418537de0183237ccd6edbfbd8312a468a75e31293b5e8413e994",
                  "pdfSha256": "d704bfd444e9bb1fa7384d5a9354d942e2cc8cf1930475b8ade9dc9ae26b48db",
                  "revision": 1,
                  "sourceSha256": "a915e228adc90ce2da9ecacc716623844d70dd4af5015be7197c7cff241043ad",
                  "worksheetId": "ms-g8-slo-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T127",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "a4530cc5013a48ddace0448e2006bc15",
                  "pb": "6290d714f59943bfbfa4bb66afe7d110",
                  "pc": "c36c8fd8c3a64b958dd217f25b3854d0"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 29,
          "title": "פונקציה קווית",
          "description": "הישר y=mx+n, השפעת m ושל n על הגרף, שרטוט לפי טבלה והתאמת גרף לנוסחה.",
          "group": "fun",
          "icon": "linear",
          "noamTopicId": "G8-T15",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T15",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-slp-01-r1",
              "label": "קצב שינוי אחיד, שיפוע וייצוג אלגברי של פונקציה קווית · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "0cbfb20a8169407a81d72bde23dddf86",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t29-a-e-ms-20261117-slp-01-r1",
                  "nativeExportSha256": "2c3ed603a87e8fb1bc510474a74146dc3946e86e265707094daf89839decde6f",
                  "pdfSha256": "253ea6436b9e302a9ccd1d9f548a65de948fbbf074ef2c264ece18940dafd813",
                  "revision": 1,
                  "sourceSha256": "c654638ca11a3a031be31975af161f6b79bef6ba58dcf3b1ed695aa491f07473",
                  "worksheetId": "ms-g8-slp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "981a6fff293544fb8b83a7a82c4d04ea",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t29-b-e-ms-20261117-slp-01-r1",
                  "nativeExportSha256": "f32290191249b304a8e77f77916cbe82daa3a3af4a62c04002258fb1576b2b73",
                  "pdfSha256": "e88eab4f9ac7e220374b5aba9e5f837b7f27bce5a6d065fd0860e6531c23b584",
                  "revision": 1,
                  "sourceSha256": "3334ede94cf44e9da410e68da20514d713499aa1fb846660131b0fe96992aafe",
                  "worksheetId": "ms-g8-slp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "6b98e84bf83541919843e8c52ca9109a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t29-c-e-ms-20261117-slp-01-r1",
                  "nativeExportSha256": "bd981363c9af5431532e64950ea325532682395135fe50d0ced7bc1a453a84a1",
                  "pdfSha256": "4333856bf50a39d6a9f97f87d4adbeb02a6f8ce5fd8a9482a28df3974bc05185",
                  "revision": 1,
                  "sourceSha256": "873d549102e4ada64c6a80ccaf49d7d6380d1fa208c5bbd3e733475de524514e",
                  "worksheetId": "ms-g8-slp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T78",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "0cbfb20a8169407a81d72bde23dddf86",
                  "pb": "981a6fff293544fb8b83a7a82c4d04ea",
                  "pc": "6b98e84bf83541919843e8c52ca9109a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 30,
          "title": "חיתוך צירים",
          "description": "נקודות חיתוך עם ציר x ועם ציר y, תחומי חיוביות ושליליות ותחומי עלייה וירידה.",
          "group": "fun",
          "icon": "dots2",
          "noamTopicId": "G8-T17",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T17",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-axi-01-r1",
              "label": "חיתוך ישר עם הצירים: נקודות חיתוך, תחומי חיוביות ושליליות, עלייה וירידה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ab6f44cc731940abb0f0923c8cb08c06",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t30-a-e-ms-20261119-axi-01-r1",
                  "nativeExportSha256": "7d0035b3f6bf1c8052e7f6d24b16cc7a9a973949cfe520c7735896c503302ee2",
                  "pdfSha256": "b15af3efca685918302dca71908d86428b96c23f1223b10aa9f5597270cbe53d",
                  "revision": 1,
                  "sourceSha256": "23fc737464a15077978fa90c8982967fe0e80abf2fcd484a41dfb28ee7aa2f92",
                  "worksheetId": "ms-g8-axi-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "fe812d051f10433ca01889d1cafda4f8",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t30-b-e-ms-20261119-axi-01-r1",
                  "nativeExportSha256": "8cb721ca2cfea9f34fffca7974be7ec2a0df4e8f3b6bbd947a23a23de2b057a3",
                  "pdfSha256": "ac50fe0fb79e58a70f8297397e3d670ef27b5e4b57592161797c31ba5d067b91",
                  "revision": 1,
                  "sourceSha256": "e4f02993a2629f73c28b6d79a95217290d28f3fe3520551bc49e0b3ceb4da02e",
                  "worksheetId": "ms-g8-axi-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "8fe99f247e854e3cab2ba3c5c5590695",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t30-c-e-ms-20261119-axi-01-r1",
                  "nativeExportSha256": "adb2f56f1f4e2cb6cbc3581b7a48b2edd991e5757e31092dd03055389befb29e",
                  "pdfSha256": "bd2353480c3d886c50135eba540c5ce34a19a9fbc2f0c729c565f4bad197b066",
                  "revision": 1,
                  "sourceSha256": "d231aba356f05f16a4724563dc35bb01ca22c6ca780bcaa1b3612077e2aee203",
                  "worksheetId": "ms-g8-axi-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T128",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ab6f44cc731940abb0f0923c8cb08c06",
                  "pb": "fe812d051f10433ca01889d1cafda4f8",
                  "pc": "8fe99f247e854e3cab2ba3c5c5590695"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 31,
          "title": "משוואת ישר",
          "description": "מציאת משוואת ישר לפי שתי נקודות או לפי נקודה ושיפוע, ובדיקת שייכות נקודה לישר.",
          "group": "fun",
          "icon": "ruler",
          "noamTopicId": "G8-T18",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T18",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261119-eql-01-r1",
              "label": "משוואת ישר: לפי נקודה ושיפוע, לפי שתי נקודות ובדיקה אם נקודה נמצאת על הישר · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "214dac653b9745b38483d1fdeb35c7ac",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t31-a-e-ms-20261119-eql-01-r1",
                  "nativeExportSha256": "fedc524271a2f7a60c83ee79e767a9dfd65e8943f7401159e779edd3ad2ab550",
                  "pdfSha256": "789e2eb9f6a76dded77c0399baab15b8120779992814161cc986dd7d0be2eae8",
                  "revision": 1,
                  "sourceSha256": "3e08e6390321a2ad20d5fc1e7b5116b50b95ba1535b24ab544a92aacd884ec63",
                  "worksheetId": "ms-g8-eql-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "3eefe9bcc1184374bee5a62ce6c80c3d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t31-b-e-ms-20261119-eql-01-r1",
                  "nativeExportSha256": "856d82dc56c695cdf4211af93640fc9e6cefe982195b9ab8e74b77247ced9d38",
                  "pdfSha256": "ae30c1d23df9da04cac9f5729c7c0ee63497d33434216a82a5ecf39978e591ff",
                  "revision": 1,
                  "sourceSha256": "3438d7df7d83007856b73d4c1ee2652f91904589505b9aff031ca219e6510ff6",
                  "worksheetId": "ms-g8-eql-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "b0ebca48fe3943f4bf717d3973317657",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t31-c-e-ms-20261119-eql-01-r1",
                  "nativeExportSha256": "98a4203e703287bd2d8ff3a686b4d17bb69dc00343bd972b021ef53359fafb89",
                  "pdfSha256": "a9a8aee06071a44e673b85fa2c593bb7e8bcd29833e1a34a664d5588d61eae08",
                  "revision": 1,
                  "sourceSha256": "aaa693419632d30d368faa26bfcf3e39ea74bc9176809167720e03d0a019f639",
                  "worksheetId": "ms-g8-eql-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T129",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "214dac653b9745b38483d1fdeb35c7ac",
                  "pb": "3eefe9bcc1184374bee5a62ce6c80c3d",
                  "pc": "b0ebca48fe3943f4bf717d3973317657"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 32,
          "title": "ישרים מקבילים לצירים",
          "description": "הישרים y=k ו-x=k, זיהוי משוואתם מהגרף ושילובם עם ישרים אחרים.",
          "group": "fun",
          "icon": "gridlines",
          "noamTopicId": "G8-T19",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T19",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-lpa-01-r1",
              "label": "ישרים מקבילים לצירים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "efbe0473c6764638959f85dfeac85def",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t32-a-e-ms-20261122-g8-lpa-01-r1",
                  "nativeExportSha256": "9962723014a14cdd92200bda8b4ef878a2a783fdce1ac1d0269bcee4296799e6",
                  "pdfSha256": "e46818076c10b6f7fb90fe2dab7e1d3b6c23f850d20f2a2b70d73ecbf4f1e844",
                  "revision": 1,
                  "sourceSha256": "cecad46d5892451949073651981e8e1bd5a8fdbe451de460d32542cd3c3c0c49",
                  "worksheetId": "ms-g8-lpa-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "30123b4ad18c42b8bef6592b18f8aee4",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t32-b-e-ms-20261122-g8-lpa-01-r1",
                  "nativeExportSha256": "78389593385194881b15256def42c6ad3e98675bb7f8233fefd0635a84bf64df",
                  "pdfSha256": "83d7cad5644a135bfb9ffe6c031ed0e4d69cff4dae439e088afdfa097ef1ce22",
                  "revision": 1,
                  "sourceSha256": "c37224ec3b94cff001d1ccef5559df203f1732b679af0b29c2132def77983955",
                  "worksheetId": "ms-g8-lpa-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3e4e4be4da914a2c807bb4fba023b9a1",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t32-c-e-ms-20261122-g8-lpa-01-r1",
                  "nativeExportSha256": "157706ceb481c57bd55dcf27008b16689e93fe102bbc62700300c1f06c182631",
                  "pdfSha256": "479e84b8b5d5e22938aa0117e3d58b763c790409a036ab4e04a2ef438f9f9e56",
                  "revision": 1,
                  "sourceSha256": "75b2e973c366a1a3a06261d671cd1792111aea02b8381874e86485b230359b82",
                  "worksheetId": "ms-g8-lpa-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T130",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "efbe0473c6764638959f85dfeac85def",
                  "pb": "30123b4ad18c42b8bef6592b18f8aee4",
                  "pc": "3e4e4be4da914a2c807bb4fba023b9a1"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 33,
          "title": "תנועה",
          "description": "בעיות מרחק, מהירות וזמן — תנועה באותו כיוון, בכיוונים מנוגדים ומפגש.",
          "group": "model",
          "icon": "arrowr",
          "noamTopicId": "G8-T10",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T10",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-mot-01-r1",
              "label": "תנועה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "9239a6c8f9b64bb598ed868ae8bd517e",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t33-a-e-ms-20261122-g8-mot-01-r1",
                  "nativeExportSha256": "cd7757ebbe86cc2a2951f9566ee0b33673245bb669822414c60163ad48fbb054",
                  "pdfSha256": "58e867a8b2e16218a57c2c91d23287cb64a98e26d692813b550556a35281c9d0",
                  "revision": 1,
                  "sourceSha256": "24da5fe2fd4572015934aabb2ee2cabb771b6bf2e337cd01546dcca7ba686dc2",
                  "worksheetId": "ms-g8-mot-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b15ed930fbb04bbc9fd3790ca99ff8f4",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t33-b-e-ms-20261122-g8-mot-01-r1",
                  "nativeExportSha256": "d32f291c56cc77309144db19cf0729ae42c46ce49da41d32362d5ca04892c895",
                  "pdfSha256": "c63506d3cec811c0769a2e2100b45a999ffd4b67bc677e01a73c8ddd56a21cfc",
                  "revision": 1,
                  "sourceSha256": "b19dc5f5cd40984ecb11ba5cd5e91d7a21a551ab480e67c449fcf5abedd1b86d",
                  "worksheetId": "ms-g8-mot-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "fed16d4e26c14a959fca80b2ea4e9d0a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t33-c-e-ms-20261122-g8-mot-01-r1",
                  "nativeExportSha256": "513c5f316dc2e8a13acfc9fdcc2d01d52c48163bccf854da832f53154928ed55",
                  "pdfSha256": "fa1178f2a8ba6a0d646c21c33f369a6cf34ee3eb595995d614cb9de8c57df248",
                  "revision": 1,
                  "sourceSha256": "bbc64408d96b091a9ccd96f3525ac21536970b919d5f048411e0b333749176de",
                  "worksheetId": "ms-g8-mot-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T148",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "9239a6c8f9b64bb598ed868ae8bd517e",
                  "pb": "b15ed930fbb04bbc9fd3790ca99ff8f4",
                  "pc": "fed16d4e26c14a959fca80b2ea4e9d0a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 34,
          "title": "אבחון אמצע שנה",
          "description": "בדיקת שליטה בנושאי המחצית הראשונה וזיהוי נקודות לחיזוק.",
          "group": "support",
          "icon": "magnify",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T26",
            "aiHintShown": false,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g8-myd-01-r1",
              "label": "אבחון אמצע השנה בכיתה ח׳ · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c9bd168ececd48bca34a725c8af0fca7",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t34-a-e-ms-20261123-g8-myd-01-r1",
                  "pdfSha256": "7e417b38d547fba89d8bbad5ea7595ad90d60686e1fe2c612c3e252a7e5ef45e",
                  "revision": 1,
                  "sourceSha256": "ed652f12c80b44d70738a3834d082acce7623b8ebdc46f3584636e8ab0c57cb6",
                  "worksheetId": "ms-g8-myd-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "88f482cfc30d4c2b8495b89f2543ff5f",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t34-b-e-ms-20261123-g8-myd-01-r1",
                  "pdfSha256": "a05f9f3c33de73fa705775c7a5b968961c757526b6ba06c5d3a01af7e90899dd",
                  "revision": 1,
                  "sourceSha256": "18b807f0ab82b7ce161f8861dbb39f25686c3191b682a03b26111b019ebd92ad",
                  "worksheetId": "ms-g8-myd-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c323ea14652347e6a40655f59aca8eb0",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t34-c-e-ms-20261123-g8-myd-01-r1",
                  "pdfSha256": "cc2cbd683298f14f157a44a0171c783bab776f1b1d6b2959b3842d4f36e964bf",
                  "revision": 1,
                  "sourceSha256": "4f0c7a42f70dd400d9db8e4d3e798ca0cce4f96e65f41da2d0fe1d31b0f532c5",
                  "worksheetId": "ms-g8-myd-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T155",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c9bd168ececd48bca34a725c8af0fca7",
                  "pb": "88f482cfc30d4c2b8495b89f2543ff5f",
                  "pc": "c323ea14652347e6a40655f59aca8eb0"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "95b614b6d463c215071f4129b3dc2d2cc355432ab1307618ce0f816371293b14",
                "independentReviewSha256": "e191dd8da5a12624a127d241d0e7c8159613e89566e9d9728a0e97b81d243e58",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 35,
          "title": "גישור ותיקון פערים",
          "description": "תרגול ממוקד לסגירת פערים בסיסיים לקראת המשך הנושאים.",
          "group": "support",
          "icon": "bridge",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T27",
            "aiHintShown": false,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-gap-01-r1",
              "label": "גישור ותיקון פערים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "194703f3d93e4ae88dfca35131cace21",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t35-a-e-ms-20261122-g8-gap-01-r1",
                  "nativeExportSha256": "f18995518041fca08cd489f0bae2bbc58fee6f89f00247c728dafa063334d2f9",
                  "pdfSha256": "eb584469e591e44821be49bdfe736013ade3e39d7c646c041f5faa638e52ecf5",
                  "revision": 1,
                  "sourceSha256": "631ea6e16df5c5426810382540eb359a30dfc5ff96275794faba3ccf579056da",
                  "worksheetId": "ms-g8-gap-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "073071967146416e8db6fd2da0368279",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t35-b-e-ms-20261122-g8-gap-01-r1",
                  "nativeExportSha256": "2db8d0fbff08eba4874eb915583794b257b06ca6f2c2fcbcee0eb5b1d9f1c3d1",
                  "pdfSha256": "fd2667e0aa6269a272291831928fe6acf6c586f891d3ec2e8f962a8a3b14f007",
                  "revision": 1,
                  "sourceSha256": "99f06bb7e4dd35018d1a488cafe5a521ff7a5316f8212e571e5e8949ca91597e",
                  "worksheetId": "ms-g8-gap-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "315f1b1a3c0c4de481720e3f87981f8c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t35-c-e-ms-20261122-g8-gap-01-r1",
                  "nativeExportSha256": "f3c5e52dda6e31d03b760c2546734ee4566ebc3d4ddd6d702089915694f7168a",
                  "pdfSha256": "cc44cdc09cd2efb6b2ca48f91936f293a5220947b99dd10196c94942d5439d77",
                  "revision": 1,
                  "sourceSha256": "98d3259a65872c93186809869e57ea17bb952c83bab9e0c1c83d36f292b47150",
                  "worksheetId": "ms-g8-gap-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T156",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "194703f3d93e4ae88dfca35131cace21",
                  "pb": "073071967146416e8db6fd2da0368279",
                  "pc": "315f1b1a3c0c4de481720e3f87981f8c"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 36,
          "title": "חפיפת משולשים",
          "description": "מושג החפיפה, התאמת קודקודים, צלעות וזוויות וזיהוי משולשים חופפים.",
          "group": "geo",
          "icon": "twotri",
          "noamTopicId": "G8-T38",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T38",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-cng-01-r1",
              "label": "חפיפת משולשים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b64687ca7ad14929b483ddd01dd067a9",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t36-a-e-ms-20261118-cng-01-r1",
                  "nativeExportSha256": "eb8a43427bd53c462e54347c521711940b752fb15fce810b2bfbc3be6c308170",
                  "pdfSha256": "bcf7fa074916816dffd4fed23255f62422d219f9d7d045ba08efa85d88a6910e",
                  "revision": 1,
                  "sourceSha256": "fe1d53c88c9aae0283f96ff8b4aa311bad329aebff0b64f44af891915611a57a",
                  "worksheetId": "ms-g8-cng-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "76f5f8e1378b46ce94a456abb93e361f",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t36-b-e-ms-20261118-cng-01-r1",
                  "nativeExportSha256": "edde96fcb0a4b92951315ce376644120a6ef3a0314c8956e825e3176c41c0ec8",
                  "pdfSha256": "3d0e932695a8c06a3139494ec8b3ce0ce8ac9830bd5ec61f9db2101f1ee7618f",
                  "revision": 1,
                  "sourceSha256": "b556e345976f2ed70e0b80d64e5f17a1de25fcbba7e7c1404bb54e99f2cc4689",
                  "worksheetId": "ms-g8-cng-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3c2f6aee91c64ee0a2d645100481948a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t36-c-e-ms-20261118-cng-01-r1",
                  "nativeExportSha256": "21fcf8c2c8858cab801346479319e7d67a6036f8abcb04d51421a202d9e89476",
                  "pdfSha256": "b2ea610b6c719bec4bebdf1c293f43828017ede162f4c3bf95403ab2ea982f69",
                  "revision": 1,
                  "sourceSha256": "01d9e5b3fbef05cb1187cd83aaf856c9669fa034af47dd6780e3f8b5cffc56ca",
                  "worksheetId": "ms-g8-cng-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T91",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b64687ca7ad14929b483ddd01dd067a9",
                  "pb": "76f5f8e1378b46ce94a456abb93e361f",
                  "pc": "3c2f6aee91c64ee0a2d645100481948a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 37,
          "title": "משפטי חפיפה",
          "description": "צ.ז.צ, ז.צ.ז, צ.צ.צ — בחירת המשפט המתאים ויישומו על סרטוט נתון.",
          "group": "geo",
          "icon": "twotri",
          "noamTopicId": "G8-T39",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T39",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-cgt-01-r1",
              "label": "משפטי חפיפה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "f80d4f621e034a82b30cdb290b10a881",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t37-a-e-ms-20261122-g8-cgt-01-r1",
                  "nativeExportSha256": "345261fd8fa03bfbcf3e187aade5c9d9e758bfaaa89ec3fdb478ee510ada5288",
                  "pdfSha256": "b1caa2ca1aac05273d019ddb0c3a157322681e0fab4b8b7e39baa8bcfc7f3701",
                  "revision": 1,
                  "sourceSha256": "d9669eed359f7b2e6c2a19d87a7f9f1140006cf9678a11421245fa1c6465a891",
                  "worksheetId": "ms-g8-cgt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "65e1e363a75d455898d6baa4d5d9b4b0",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t37-b-e-ms-20261122-g8-cgt-01-r1",
                  "nativeExportSha256": "9db4cfafea113e5f0925c72297d5dc16404d8e00d7905a8c84488a04c8f9f4ac",
                  "pdfSha256": "c657866b1b64d6358e068ad1bc0c433da9f94b0d3ccb467f6d250e4fdd22d50f",
                  "revision": 1,
                  "sourceSha256": "f84786d8fa2640b33a342cee3d5340297177053cdf22515552653658cd4cca33",
                  "worksheetId": "ms-g8-cgt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "46e79aa1092c4d24a17170158c2e082e",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t37-c-e-ms-20261122-g8-cgt-01-r1",
                  "nativeExportSha256": "09dd2a6450c15c335ba41c8b948394ff4301a64b3eae922b338647c9e5bc1739",
                  "pdfSha256": "32e61ae0af722b7f1e483a6c9d9c4d42c749020fda8d973ac9f11d26f951405f",
                  "revision": 1,
                  "sourceSha256": "efde0fcfcc42c9d60f3ed779cbe934211defa3513b056f4d8b5e885435ec1bb5",
                  "worksheetId": "ms-g8-cgt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T131",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "f80d4f621e034a82b30cdb290b10a881",
                  "pb": "65e1e363a75d455898d6baa4d5d9b4b0",
                  "pc": "46e79aa1092c4d24a17170158c2e082e"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 38,
          "title": "הוכחה גאומטרית",
          "description": "מבנה ההוכחה: נתון, צריך להוכיח, טענות ונימוקים וסדר לוגי נכון.",
          "group": "geo",
          "icon": "clipcheck",
          "noamTopicId": "G8-T40",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T40",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-gpr-01-r1",
              "label": "הוכחה גאומטרית · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "11cbcb3de8974d6d84f30264ecbb0e3d",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t38-a-e-ms-20261122-g8-gpr-01-r1",
                  "nativeExportSha256": "d2a67c4a804afc1fdfbeef5b1a8442c6180c2bc5e020c4e05b4cf5afc4015242",
                  "pdfSha256": "c27247ed9d72cae020d3775d9c65fcedc8e3f1b7eac846f04c584a135b6a5231",
                  "revision": 1,
                  "sourceSha256": "1e217cabc163c61203d0f4c33d3c4d2e5bcc6ffee7a61b25b4bf62060f2d6f50",
                  "worksheetId": "ms-g8-gpr-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "5c26597c103246d88f96ed6f586a3fdc",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t38-b-e-ms-20261122-g8-gpr-01-r1",
                  "nativeExportSha256": "e88387597573baeba50748c9680020ff1e242240bc62ea604021d0cac1eb4865",
                  "pdfSha256": "185b8717538117c283beda1194c630289cdec400be445558757d04eadbaf0240",
                  "revision": 1,
                  "sourceSha256": "f1e548376bbaae91f45fb2b86443e6849d51c28078dda38f9b1e9e85efe2ee5e",
                  "worksheetId": "ms-g8-gpr-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "4c138427e2dd48dd840105d5f1f317b7",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t38-c-e-ms-20261122-g8-gpr-01-r1",
                  "nativeExportSha256": "9e8ebac604581db5f43d2517be9603330ee3cc6fb8f12006597d67505ade0dc4",
                  "pdfSha256": "cc52ed2d2a5afe82241aa584a113db3c7845005592abd1709fa88da02f2300df",
                  "revision": 1,
                  "sourceSha256": "d48e57bd09c6c5ffecfbbb8caac1e0e5fa4947f05d3ee71777ebe5a9ad4dcd39",
                  "worksheetId": "ms-g8-gpr-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T132",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "11cbcb3de8974d6d84f30264ecbb0e3d",
                  "pb": "5c26597c103246d88f96ed6f586a3fdc",
                  "pc": "4c138427e2dd48dd840105d5f1f317b7"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 65,
          "title": "הוכחות בחפיפת משולשים",
          "description": "דף מסכם: בחירת משפט החפיפה המתאים, איתור נתונים נסתרים וכתיבת הוכחה מלאה עם טענה ונימוק לכל שלב.",
          "group": "geo",
          "icon": "clipcheck",
          "noamTopicId": "G8-T65",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T65",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-tcp-01-r1",
              "label": "הוכחות בחפיפת משולשים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "efdb131ccf79417499a1ca18650c3fd1",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t65-a-e-ms-20261122-g8-tcp-01-r1",
                  "nativeExportSha256": "d2f852842d41e576f7bed695e9b26a7f205c94da35171f958908fe10feb2e2c4",
                  "pdfSha256": "17fa5a0ea28f7caa76a5d8701d159044220f9fa54b37a44277f92295fbebf63c",
                  "revision": 1,
                  "sourceSha256": "1316d79e66e8007c6cd2f48eb7489ad59b21b094724ea9e8fbe6ecf96c9c4009",
                  "worksheetId": "ms-g8-tcp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a9bacffce45649a58debb7e5400a6f6f",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t65-b-e-ms-20261122-g8-tcp-01-r1",
                  "nativeExportSha256": "52728d4db173f6f9f43f54d1bd6760fe3a60914e4466b177d9eb240adfa4982a",
                  "pdfSha256": "fbc379f1abe3415b45abe72ab49d3392cc01905496a5140d3fd8986367aead1b",
                  "revision": 1,
                  "sourceSha256": "c085e80de76ad2ac18dc1a423a7591faaf1f0ecde8e6c1ef75dd28244ffb1850",
                  "worksheetId": "ms-g8-tcp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "effee3fa7534439db4617939b6a6b9ba",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t65-c-e-ms-20261122-g8-tcp-01-r1",
                  "nativeExportSha256": "a439561db443a0db1daca5edc76ba14e6180406c16fb12e8f92496fd0fb51dc9",
                  "pdfSha256": "736662a9708d6eb0d63ddcbe6e0693203802aac2223dc95a6ff1eec3ec81ba42",
                  "revision": 1,
                  "sourceSha256": "c6368bff2e4860a6a18c44a424ccab67f255dd590182e92ce4c9ca72db9e3a3e",
                  "worksheetId": "ms-g8-tcp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T133",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "efdb131ccf79417499a1ca18650c3fd1",
                  "pb": "a9bacffce45649a58debb7e5400a6f6f",
                  "pc": "effee3fa7534439db4617939b6a6b9ba"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 39,
          "title": "זווית חיצונית",
          "description": "משפט הזווית החיצונית, סכום זוויות במשולש ויישומים בחישוב זוויות.",
          "group": "geo",
          "icon": "angle",
          "noamTopicId": "G8-T41",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T41",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261116-tri-03-r1",
              "label": "זווית חיצונית למשולש — חישוב, משוואות והוכחה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "5644fcd61f6147b5a5b951933aae2484",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t39-a-e-ms-20261116-tri-03-r1",
                  "nativeExportSha256": "b278aa0c9e1aedd26ae06803356d698d45bcecf50686e0c3d31ff980b35eefc9",
                  "pdfSha256": "5dc990973034bcb88f31723af700e29046de61ecf77dc4fba9a1ce24915d6d31",
                  "revision": 1,
                  "sourceSha256": "fcce57307ca8555719fc989f4a631988467e1bf6bc9ddf3cad4474d14ef9bf81",
                  "worksheetId": "ms-g8-tri-03-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "aba931d4fa104724861715f6371ea6a8",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t39-b-e-ms-20261116-tri-03-r1",
                  "nativeExportSha256": "7ffb39d26682bd980a02febbdda5d158a2ada437e7f10b5e41154a889526a4fe",
                  "pdfSha256": "83ec5a5f73a90a614aed3c9be05a49a38a926f196300a3d2693b6bcad9f9b767",
                  "revision": 1,
                  "sourceSha256": "f05c086a361af7966998809f3a063e3ec829f31b7cd2ae0eed2cfc4bef7debcc",
                  "worksheetId": "ms-g8-tri-03-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "1cd7f1fd17dd452b9cfbf9ac67ced3e2",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t39-c-e-ms-20261116-tri-03-r1",
                  "nativeExportSha256": "f65b40e8a9efe934d046832f8b36c86d90a6a043f9fee674d75c9b64bfe77191",
                  "pdfSha256": "33c04186f533db3e2fa0c2a384f7445130cb92bb00140dbd4c41bf161f035f5b",
                  "revision": 1,
                  "sourceSha256": "c16341904e404cac1593980cde2ea6ac0741f47368cbccb83fbeadca1d89e1e5",
                  "worksheetId": "ms-g8-tri-03-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T74",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "5644fcd61f6147b5a5b951933aae2484",
                  "pb": "aba931d4fa104724861715f6371ea6a8",
                  "pc": "1cd7f1fd17dd452b9cfbf9ac67ced3e2"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 40,
          "title": "משולש שווה־שוקיים",
          "description": "ישרים מקבילים וזוויות, תכונות משולש שווה-שוקיים, זוויות בסיס, חוצה זווית ושאלות הוכחה.",
          "group": "geo",
          "icon": "tritick",
          "noamTopicId": "G8-T42",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T42",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-tri-02-r1",
              "label": "משולש שווה־שוקיים — תכונות ומשפטים הפוכים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "640b11e5b8954fa1ab05c37df5983647",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t40-a-e-ms-20261117-tri-02-r1",
                  "nativeExportSha256": "52f81a42c454aec64f7057a5c038f5c6d6b037c7352300123d1ee66fd9f0f39a",
                  "pdfSha256": "d1e70e8e64da9d57e650a388a9ab5f5b34cc8b28bca29cea0da39ac56bf844ff",
                  "revision": 1,
                  "sourceSha256": "f37cbea519edb30c31cd3ee234222bfaf2a6673a4b38a3aab294dbb4c521cff9",
                  "worksheetId": "ms-g8-tri-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "0d31d5116c6949b0833007add8f03713",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t40-b-e-ms-20261117-tri-02-r1",
                  "nativeExportSha256": "bc994fdee6f5763e24a5b0b425085117da7e2b756bfec95135768b3d6f0290f7",
                  "pdfSha256": "c4eed0d385c6a1b39dd0cbe8ed32017ba5be4d5471f2b784d254c310960eeae0",
                  "revision": 1,
                  "sourceSha256": "ce4ba4eeaac4edebf484745ca086b88e783d55c03fb5839e6acadefe8bad46e3",
                  "worksheetId": "ms-g8-tri-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3903e1ae817d4b4299f76ccc6294c579",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t40-c-e-ms-20261117-tri-02-r1",
                  "nativeExportSha256": "fd8a6999d6b70c24a2e1f939012e43117c69dae763d3fdec4e07d4f54b33b2a6",
                  "pdfSha256": "d07b7a4417c834e0fe0819f5f07afac6ffe640656299cf009055ae6f1beb881f",
                  "revision": 1,
                  "sourceSha256": "d174b564896ae6dd7831db199c19a2b21e576bd193578909f927a121b20e5ab2",
                  "worksheetId": "ms-g8-tri-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T73",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "640b11e5b8954fa1ab05c37df5983647",
                  "pb": "0d31d5116c6949b0833007add8f03713",
                  "pc": "3903e1ae817d4b4299f76ccc6294c579"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 41,
          "title": "הוכחה — שווה־שוקיים",
          "description": "המשפט והמשפט ההפוך, שימוש בחפיפה להוכחת שוויון שוקיים ושאלות הוכחה מורכבות.",
          "group": "geo",
          "icon": "clipcheck",
          "noamTopicId": "G8-T43",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T43",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-isp-01-r1",
              "label": "הוכחה — שווה־שוקיים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "debd90d7ccca4a9c8e54fe378907be3e",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t41-a-e-ms-20261122-g8-isp-01-r1",
                  "nativeExportSha256": "0052b7a1d91a38b8813fb320076358e6fa9212d19abd91b7fcd59b67747a972e",
                  "pdfSha256": "7388955202ec8d6a638e46912104fc962a85564879cf42592ef7033d3ac9431a",
                  "revision": 1,
                  "sourceSha256": "0e9290ce6cfc888e75b0c208500077b03fe5eeb762b9401860d8fe78be5fc076",
                  "worksheetId": "ms-g8-isp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b40b70c0f2ca4a8494fa8c230536fba6",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t41-b-e-ms-20261122-g8-isp-01-r1",
                  "nativeExportSha256": "251c541451f7ab0fa751fa01f0647a3321cccc5bf2b16dbeee5e97fe26ec758a",
                  "pdfSha256": "8c7f594fb1ddac2a055957c3900ac6035dbb675247b78d27d20af0374a33841e",
                  "revision": 1,
                  "sourceSha256": "8c244c13b30d1963505f54f674df2f04503acf897e92453ac0cb045981c0635e",
                  "worksheetId": "ms-g8-isp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "e772bb171903438793fec939b0a90b82",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t41-c-e-ms-20261122-g8-isp-01-r1",
                  "nativeExportSha256": "4496c62395fa27561017aae52027696c559bd0e81a946012d1425c91f1c138a3",
                  "pdfSha256": "55cb7f2fb1186442145510d878c14d94d6cebbdb60a92e0e8f4c6be20b709231",
                  "revision": 1,
                  "sourceSha256": "1cb7a492b46841627f018e1768e5f2be983945d5c4121b55b3defe9ed4ed2b9b",
                  "worksheetId": "ms-g8-isp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T134",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "debd90d7ccca4a9c8e54fe378907be3e",
                  "pb": "b40b70c0f2ca4a8494fa8c230536fba6",
                  "pc": "e772bb171903438793fec939b0a90b82"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 42,
          "title": "התיכון במשולש",
          "description": "תיכון לצלע ותכונותיו, התיכון ליתר במשולש ישר־זווית ושימוש בו בהוכחות.",
          "group": "geo",
          "icon": "medtri",
          "noamTopicId": "G8-T44",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T44",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-tri-01-r1",
              "label": "צלעות במשולש ותיכון במשולש · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "719986b02f9641a78106efbb18ef2cf8",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t42-a-e-ms-20261117-tri-01-r1",
                  "nativeExportSha256": "a68a5823fb094d9a3d230212bc0d6805baca19a32915f13a84e5b93371928b48",
                  "pdfSha256": "ee3c30cc81cdf61c90c6325734062934d468098491e5caeab3c2afba82a9991c",
                  "revision": 1,
                  "sourceSha256": "03a6c154d400ab54fc92c969f09896dfd19e6c91ea6e81d5859fec5c619c043a",
                  "worksheetId": "ms-g8-tri-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f03bf993fba243ef987a4802b6b45f36",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t42-b-e-ms-20261117-tri-01-r1",
                  "nativeExportSha256": "69952aea19e68371dbcdfce3f2ce78af3396d14d090e152c4d7e89394dbc23cf",
                  "pdfSha256": "6865e97a08ae41bc6d405e96da31b5587db7dcb9ef62efd27c068e2b83abf486",
                  "revision": 1,
                  "sourceSha256": "e68a59cb6f4cfa7901ab37ab0cc1b53fd6794e71bcfaee32da13f157848ad123",
                  "worksheetId": "ms-g8-tri-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "0d51bacd6d7045b2bc4b9db284502dbc",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t42-c-e-ms-20261117-tri-01-r1",
                  "nativeExportSha256": "896e50db2337b828e9d726d23b5f1d826088cf95b51622273b342abe12b570cf",
                  "pdfSha256": "fc0de590a2b66a5d33b43b2e03be0a208abce51169dc3056f4a21af14067643b",
                  "revision": 1,
                  "sourceSha256": "8ad26a1192cdadd2c07257f88ba7c20fabbe228701dc192e04b9919cf5b1ff98",
                  "worksheetId": "ms-g8-tri-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T72",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "719986b02f9641a78106efbb18ef2cf8",
                  "pb": "f03bf993fba243ef987a4802b6b45f36",
                  "pc": "0d51bacd6d7045b2bc4b9db284502dbc"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 43,
          "title": "דמיון משולשים",
          "description": "יחס דמיון, התאמת צלעות וזוויות, חישוב אורכים חסרים וקנה מידה.",
          "group": "geo",
          "icon": "twotri2",
          "noamTopicId": "G8-T45",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T45",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-g8-sim-01-r1",
              "label": "דמיון משולשים — התאמה, יחס הדמיון ויישומים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "690f5fcdce364f288c27a9326ef9a0cc",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t43-a-e-ms-20261117-g8-sim-01-r1",
                  "nativeExportSha256": "9c9a89f8dd903b5037c3d45ff0925f5275d0b86e20d32ac2297a8b640461ecc8",
                  "pdfSha256": "986de8f01ce92e5e35a5711f40ecd2c22cbd38187870e7f6f24dfd7d4d8990f5",
                  "revision": 1,
                  "sourceSha256": "b4ef9f48f48fc32f950132afd31cc4e7cfabdd64771b040aa85a7fd5a64e2687",
                  "worksheetId": "ms-g8-sim-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "6218e14b0d1c4a2db2f893ce92a50d74",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t43-b-e-ms-20261117-g8-sim-01-r1",
                  "nativeExportSha256": "955868e1c5c2ca6d0d1d09e0b9a95139631b8b16f45aa6383ca805542d992755",
                  "pdfSha256": "e513c9580aee77b040b03043be7560c857e6e1d2ae9251dbfb50dda6c2dd3f5e",
                  "revision": 1,
                  "sourceSha256": "43587f7425395484f7664be2b0a1387820b6a25e83d911f10e6cb9643fc5ddf9",
                  "worksheetId": "ms-g8-sim-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3d030557d6ed444dafd26b25552a9eb2",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t43-c-e-ms-20261117-g8-sim-01-r1",
                  "nativeExportSha256": "66009fc82188d2efa186bb22957c072e1e9f28f74a4a1e20e0db8fccb527998b",
                  "pdfSha256": "6c24e2cac1c7c25738347c01c62b04a2ebcedb41744527888df492c53eb6d33b",
                  "revision": 1,
                  "sourceSha256": "f993f51f0fa0dac46f0132dc235a807234772fabd93c9a006dd072b4569c4778",
                  "worksheetId": "ms-g8-sim-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T99",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "690f5fcdce364f288c27a9326ef9a0cc",
                  "pb": "6218e14b0d1c4a2db2f893ce92a50d74",
                  "pc": "3d030557d6ed444dafd26b25552a9eb2"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 44,
          "title": "הוכחת דמיון",
          "description": "משפטי הדמיון, כתיבת הוכחה מלאה והסקת שוויון יחסים בין צלעות.",
          "group": "geo",
          "icon": "twotri2",
          "noamTopicId": "G8-T46",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T46",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-smp-01-r1",
              "label": "הוכחת דמיון משולשים לפי זווית־זווית · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "1169e605ee4349bb919a2b67531721a5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t44-a-e-ms-20261122-g8-smp-01-r1",
                  "nativeExportSha256": "8167ee92133652020531036b082b34bc9eb730079d5dc56246e58a4cca3ac0e7",
                  "pdfSha256": "74b96f93e40b164c603e4808815c8906781eeb04930d92d05cc1bc8f6d8fe4e3",
                  "revision": 1,
                  "sourceSha256": "795c0d568651952e46932808c9ad993c01e775943a8ec4b004f78f5d6f018cc6",
                  "worksheetId": "ms-g8-smp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "1c8156c9865e4b66988231d2874b123a",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t44-b-e-ms-20261122-g8-smp-01-r1",
                  "nativeExportSha256": "26b5b95b48fafdb6b49bc35b51b73cd743146c706d46f83b448095119b5e17e8",
                  "pdfSha256": "0c6fe1ebbbd1528e7506107f512f16956289990d7c6409193758b0505853e993",
                  "revision": 1,
                  "sourceSha256": "cdd7c289c96ae1d4b8747f5a44d7b8280a0bdb5092f8143733b12745e6a023bd",
                  "worksheetId": "ms-g8-smp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "d1695e464ceb43ddbd13b21f3fe9dd0a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t44-c-e-ms-20261122-g8-smp-01-r1",
                  "nativeExportSha256": "2f3a60734f032e71ab59c3c071d7ff7141a0d7de5f8db29367d2c3471cca09bf",
                  "pdfSha256": "b3d39447bc1e772889f91f0f3be5b6b144e0b0051981242ec7017747edbdc54f",
                  "revision": 1,
                  "sourceSha256": "614dcb8155b7d2486766d76a96b46ffbcc7d98ed5d2d39950addd03aafbd7ae1",
                  "worksheetId": "ms-g8-smp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T135",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "1169e605ee4349bb919a2b67531721a5",
                  "pb": "1c8156c9865e4b66988231d2874b123a",
                  "pc": "d1695e464ceb43ddbd13b21f3fe9dd0a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 45,
          "title": "יחס שטחים",
          "description": "יחס ההיקפים ויחס השטחים במשולשים דומים ובעיות יישום.",
          "group": "geo",
          "icon": "sq2",
          "noamTopicId": "G8-T47",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T47",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-sar-01-r1",
              "label": "יחס שטחים של משולשים דומים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "5fbe850f5e6c4acba4aaf3f5b9372cbe",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t45-a-e-ms-20261122-g8-sar-01-r1",
                  "nativeExportSha256": "026afdeea5f6cd4a525f2a5648cd3afff3f4e8459ebe0ec1b17618fe203b8c1a",
                  "pdfSha256": "bc6e919b71611652ed64d07076bfb225d2f43c39a6f7ddafa4d7ac2b8bc5f617",
                  "revision": 1,
                  "sourceSha256": "d874e779bed4f4abbef05f3004375379229c10e0c77afa05a9ef2dff1787b303",
                  "worksheetId": "ms-g8-sar-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "5a59340b7af24d66b621e6ceeeaa8915",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t45-b-e-ms-20261122-g8-sar-01-r1",
                  "nativeExportSha256": "ab71893bc38e2fa0ef15b4b207fb7384fecf357a1e4597611a9248da8cf24f48",
                  "pdfSha256": "f193d24d5bc527e49b1bab05594b2e9809aa25741d84ea1a8ff1a409dabf1ba1",
                  "revision": 1,
                  "sourceSha256": "6dabc60635bc34930a7b5a4521b1efcd0034b9a7cd12de32702a6e2d56d6a30a",
                  "worksheetId": "ms-g8-sar-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "e77131b3c0434dc59c71dddd6c660d13",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t45-c-e-ms-20261122-g8-sar-01-r1",
                  "nativeExportSha256": "7c68ec088489d36328f28ebd80b0467a68189ab74cb0fdbbc35703a341b0fb64",
                  "pdfSha256": "d4e50e41ad86b6a0885f623588135340c76002dfedbfcf9f3b9c90b9263ed78b",
                  "revision": 1,
                  "sourceSha256": "ba3ab479004152f81bd8408d38e724228575f22dd015d605f50007ac3424a948",
                  "worksheetId": "ms-g8-sar-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T136",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "5fbe850f5e6c4acba4aaf3f5b9372cbe",
                  "pb": "5a59340b7af24d66b621e6ceeeaa8915",
                  "pc": "e77131b3c0434dc59c71dddd6c660d13"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 46,
          "title": "מילוליות — בחירת נעלמים",
          "description": "בחירת נעלם מתאים, בניית משוואה מתוך סיפור, פתרון ופירוש התשובה בהקשר.",
          "group": "model",
          "icon": "speech",
          "noamTopicId": "G8-T09",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T09",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-wpe-02-r1",
              "label": "שאלות מילוליות בעזרת משוואה — תנועה, אחוזים ויחס · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "1f03234e661245f9ad63b541b5e79cc9",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t46-a-e-ms-20261117-wpe-02-r1",
                  "nativeExportSha256": "f74a997fe7110179166b6c09f822ca8c596861d1f33a17e7a4ec23288dd4423f",
                  "pdfSha256": "1adee090afd3b2dbeff5b938e6b1dab1d6b14d70b9d15750e76dc71ce5f05c8d",
                  "revision": 1,
                  "sourceSha256": "06dc51c48fe2a487f6d25ca7a94791ae7f5ee1935bb69ce794a1f21fd6852435",
                  "worksheetId": "ms-g8-wpe-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "e0f46b7c1499441da318de6ce2a96e40",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t46-b-e-ms-20261117-wpe-02-r1",
                  "nativeExportSha256": "ba948dc70bd515fa238cf784763ccac104094ffebc758b9eb88006c26a539fe9",
                  "pdfSha256": "7c9e97ba850eaae9608b8720f531447f9b3c75863c2e11f80ac935fb51c042d0",
                  "revision": 1,
                  "sourceSha256": "c31dc3c9296329dfc1631d3b43a1cab6f84ec5c58c20dc15ea6e9c7cf7c21d43",
                  "worksheetId": "ms-g8-wpe-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "7c0ca323926146c79e789b614e4e2ba3",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t46-c-e-ms-20261117-wpe-02-r1",
                  "nativeExportSha256": "907d7dae1b2b3a5536ddc248e4b7e250bc6c9f26db0b80cf64fd5199bb37d718",
                  "pdfSha256": "a1105ea26af3784bdbabf2c155901542b9d28be19b9571ca1c378ab1796c9dd0",
                  "revision": 1,
                  "sourceSha256": "4d302a6b33023ab46cffad91619fb88ce97225d6ea264836605eb854d7cc5e45",
                  "worksheetId": "ms-g8-wpe-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T71",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "1f03234e661245f9ad63b541b5e79cc9",
                  "pb": "e0f46b7c1499441da318de6ce2a96e40",
                  "pc": "7c0ca323926146c79e789b614e4e2ba3"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 47,
          "title": "מערכות — חיתוך גרפי",
          "description": "פתרון מערכת שתי משוואות בעזרת שרטוט ונקודת חיתוך, מקרים של אין פתרון ואינסוף פתרונות.",
          "group": "alg",
          "icon": "cross2",
          "noamTopicId": "G8-T06",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T06",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261116-sys-01-r1",
              "label": "מערכת שתי משוואות — משמעות גרפית ונקודת חיתוך · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "9f34fe91d16048e4a01182a4225ef8dd",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t47-a-e-ms-20261116-sys-01-r1",
                  "nativeExportSha256": "2a7b63ee1dca7efa35c0bd0b8ff71b7c59a39a7f7f2bceec036fa753ec6f534f",
                  "pdfSha256": "2c4d7593f268f48155ea093c8661334fb56e9b34bbb601ec40673cb542c6f354",
                  "revision": 1,
                  "sourceSha256": "b1cefd37a269837794a1352d295320fb4531269c41d49564ece438deedc62710",
                  "worksheetId": "ms-g8-sys-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "99d49eb57b3f44c1b9da694de64dd784",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t47-b-e-ms-20261116-sys-01-r1",
                  "nativeExportSha256": "2e196e16967877b8a7eedbb12d078b061a6923481703815d0a90bfdfb3f87ce7",
                  "pdfSha256": "7220fb8cf22ddf3794860d946c01038fb6d884f4f77693ed52f5773d3bb9c7cb",
                  "revision": 1,
                  "sourceSha256": "ed2549783b87f8bb1700c0546024440688cc17b3fc544b4b80b65cfe02a941ac",
                  "worksheetId": "ms-g8-sys-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "0da4a3b18ac542cba22c8d6ef261f14a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t47-c-e-ms-20261116-sys-01-r1",
                  "nativeExportSha256": "1ad54065fd5031677dbb15cd4931031f1350bb438e4f090696a525271817d3ca",
                  "pdfSha256": "47a3e6ed6c094a237274ed358940363a52b0ed6d0499f24771dbf12fe8be66ae",
                  "revision": 1,
                  "sourceSha256": "f4f59ff6ec79f46b848ff0df3b3ae71fbed5a59e529b3779c9ee7555215ae20b",
                  "worksheetId": "ms-g8-sys-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T76",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "9f34fe91d16048e4a01182a4225ef8dd",
                  "pb": "99d49eb57b3f44c1b9da694de64dd784",
                  "pc": "0da4a3b18ac542cba22c8d6ef261f14a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 48,
          "title": "מערכות — פתרון אלגברי",
          "description": "שיטת ההצבה ושיטת החיבור והחיסור, בחירת השיטה היעילה ובדיקת הפתרון.",
          "group": "alg",
          "icon": "syseq",
          "noamTopicId": "G8-T07",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T07",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261116-sys-02-r1",
              "label": "פתרון אלגברי של מערכת משוואות ושאלות מילוליות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "41331d06b2fd4252b9ba4ca4d821c1bc",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t48-a-e-ms-20261116-sys-02-r1",
                  "nativeExportSha256": "081f03d51faa88747b3237838b8537c1de341d48b1a92c9e7a8a7d823ad125dc",
                  "pdfSha256": "efb4faed8e122809e9079acdbf52d3f8166d8a0eaa69090f96daa1eea9cbf64a",
                  "revision": 1,
                  "sourceSha256": "9e7124d0ed54cd7a0931cf6630fed5ba964e49a61624a145d8cc1dfc8dffe511",
                  "worksheetId": "ms-g8-sys-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "8fd491d30fb94f34b8b360e72940b8cf",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t48-b-e-ms-20261116-sys-02-r1",
                  "nativeExportSha256": "f947385ba714916a4d2c215fc3368d864de3e47f9aa34551024bd816786dfd49",
                  "pdfSha256": "985a85bc6cbd939ba3f03d00373b274b53eb0cbc84941eab71b66efe5cc1122d",
                  "revision": 1,
                  "sourceSha256": "6fe50cd5922dfb47c5f2286f36c46c5a6f917253c24fdd50dc09a1c0ba133eaa",
                  "worksheetId": "ms-g8-sys-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3cd341ef5c2f4f029ef2cb18de0a482f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t48-c-e-ms-20261116-sys-02-r1",
                  "nativeExportSha256": "8f8f4e3f5ec9e555e7edcb8b57dc0892e85313b196a248fad8bcd5bbed01e7ee",
                  "pdfSha256": "bfd27c6279ec62a2c1e963e73ef7597f2d5f85df31bea9a67a6eececc8430a39",
                  "revision": 1,
                  "sourceSha256": "4f7d78aad2b31dd5c83e54ea529386ce063eb6fdf6e89c48b577388856927d92",
                  "worksheetId": "ms-g8-sys-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T77",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "41331d06b2fd4252b9ba4ca4d821c1bc",
                  "pb": "8fd491d30fb94f34b8b360e72940b8cf",
                  "pc": "3cd341ef5c2f4f029ef2cb18de0a482f"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 49,
          "title": "מערכות — מידול",
          "description": "תרגום בעיות מילוליות למערכת שתי משוואות בשני נעלמים ופירוש הפתרון בהקשר הבעיה.",
          "group": "alg",
          "icon": "speech",
          "noamTopicId": "G8-T08",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T08",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-swp-01-r1",
              "label": "מערכות — מידול · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ff3ba41e284b4d82a52cfa147724e405",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t49-a-e-ms-20261122-g8-swp-01-r1",
                  "nativeExportSha256": "fceb2733999ea0e9975b1c8137e8e9be8d1f03916d6736c1c8615ea32a73c4e3",
                  "pdfSha256": "45fe5e25091994e9fa13fae3499efcee9844cbe801e445ac45eb9acf8e89eb7b",
                  "revision": 1,
                  "sourceSha256": "a323d7e57f1041a9941fc92d10d323e1ca2f441d1c668dfecd0429f2a486480e",
                  "worksheetId": "ms-g8-swp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f59e96980df64c9881f04ab89b24486f",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t49-b-e-ms-20261122-g8-swp-01-r1",
                  "nativeExportSha256": "cdf80f23364d20eebc12e159c6a12cc29d36db7542d3f744aef61eddcbd839ae",
                  "pdfSha256": "e9f118d2f8bcf2c4bb78208db63d47ee0b15f75ddbe458ac0ac8b258e07aab04",
                  "revision": 1,
                  "sourceSha256": "c5fa5e41ac7f34cdd3b4946a2d8259b5ca7a16f29509dddcc6f9b003a02b4fbe",
                  "worksheetId": "ms-g8-swp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "27f85ebff2bd4e16ac6cfa67424e1b9c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t49-c-e-ms-20261122-g8-swp-01-r1",
                  "nativeExportSha256": "946ae266f1bcdf3081df8101e49b688e3ecd6b4b403479d65f05a685c0a80f32",
                  "pdfSha256": "b9cfa2754d4272749eac49063fb8086caca05cbede10379e566a32a54d54245e",
                  "revision": 1,
                  "sourceSha256": "82e6b2a5a380b6cc52f5fface0fd6a5c062330b40e349b1f8cf4bcdda7bd8254",
                  "worksheetId": "ms-g8-swp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T138",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ff3ba41e284b4d82a52cfa147724e405",
                  "pb": "f59e96980df64c9881f04ab89b24486f",
                  "pc": "27f85ebff2bd4e16ac6cfa67424e1b9c"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 50,
          "title": "הסתברות — מרחב תוצאות",
          "description": "מרחב מדגם, מאורע, ספירת תוצאות והסתברות במרחב אחיד.",
          "group": "data",
          "icon": "dice",
          "noamTopicId": "G8-T36",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T36",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-prb-01-r1",
              "label": "הסתברות — מרחב מדגם, הוגנות ומאורע משלים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "4568e4125edf487f85294aee82015e20",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t50-a-e-ms-20261117-prb-01-r1",
                  "nativeExportSha256": "a9aa2d559b613a3ef2cf937c0ae4c3bfec66035dcfd1ef3de4ed3736449ef8f5",
                  "pdfSha256": "d7bfb439817c23e8cb2d75323d1d35625ac1bc942068e2071d8e475d75f8f8b6",
                  "revision": 1,
                  "sourceSha256": "50d10a45837e3e11fad39cbb7774a1cd3221696d0c15a512929e75c27be15511",
                  "worksheetId": "ms-g8-prb-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "28821bec9d0841a2b33ef41b8c45b3be",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t50-b-e-ms-20261117-prb-01-r1",
                  "nativeExportSha256": "f5dd7009ef05c3b54e319acd1f5d04f7fc79e89bb53e24944c6962fdf3289506",
                  "pdfSha256": "d53885b236f9a919ebb19004a9ec9d8a6c4dd932a6f8d413eb298763438c2ce6",
                  "revision": 1,
                  "sourceSha256": "f1a24dacb84d42663fcb212ec993dc168eff8fdcbba52ebf6685a89f6d3a8d15",
                  "worksheetId": "ms-g8-prb-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "28b77f244b6745aaa5c98110779299cf",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t50-c-e-ms-20261117-prb-01-r1",
                  "nativeExportSha256": "da3bd74c18369b426481fd99850f465bb2cfe9ffda5e5eb040caff92060337a0",
                  "pdfSha256": "a854fdd777627f590299169b97af3676f9e6a332fed6604f0164a79d2aaeb5f6",
                  "revision": 1,
                  "sourceSha256": "52551f2376f138482dfad7a1c7d4139947a9418383e30e321171002ad5678f0a",
                  "worksheetId": "ms-g8-prb-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T88",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "4568e4125edf487f85294aee82015e20",
                  "pb": "28821bec9d0841a2b33ef41b8c45b3be",
                  "pc": "28b77f244b6745aaa5c98110779299cf"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 51,
          "title": "הסתברות — ניסוי והוגנות",
          "description": "שכיחות יחסית מול הסתברות תאורטית, ניסויים חוזרים ובדיקת הוגנות של משחק.",
          "group": "data",
          "icon": "flask",
          "noamTopicId": "G8-T37",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T37",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-pef-01-r1",
              "label": "הסתברות — ניסוי והוגנות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "43fb2aecdfd94454a14919a2f19da501",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t51-a-e-ms-20261122-g8-pef-01-r1",
                  "nativeExportSha256": "34af34520746a2ccd144d2b4be76973a07bac8657a2af90c413910c8d2bb420f",
                  "pdfSha256": "f28490435cb80e5e36c84a7a064552404d6c551ea1b730cab89bf487be3afd4f",
                  "revision": 1,
                  "sourceSha256": "4e6d1659f806fee2923988d1fb3a6f916683a5dcd4366ac323f936d5db6573d8",
                  "worksheetId": "ms-g8-pef-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "32720168554b428e8fa5a02d8a5815c7",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t51-b-e-ms-20261122-g8-pef-01-r1",
                  "nativeExportSha256": "dc08c8ce74b27247baf90f8abcd48c1200ca084c6111b23faf17acf85c1623c6",
                  "pdfSha256": "278c8f99476d38377826caecb5a77484319078d42b2b0cc0725e117ee1cf6512",
                  "revision": 1,
                  "sourceSha256": "d915b1d2b3375fd1ed4037b3f7f9622afd9a98517db6bf0afef0cf48262b0e73",
                  "worksheetId": "ms-g8-pef-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "79aa9091429e4141ad405a296f1bd960",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t51-c-e-ms-20261122-g8-pef-01-r1",
                  "nativeExportSha256": "ee5b976d22a617446e67edd178e2bfb5dd3d70ca191c1437087566e9883626aa",
                  "pdfSha256": "92be10bf1a3dea42df119e33469a9ed9a10822114569ea3a42abc778e1d864a6",
                  "revision": 1,
                  "sourceSha256": "a7d7fa52a35baf2440318a0450e1ca82210887cb984789993279f6cac53ab579",
                  "worksheetId": "ms-g8-pef-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T147",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "43fb2aecdfd94454a14919a2f19da501",
                  "pb": "32720168554b428e8fa5a02d8a5815c7",
                  "pc": "79aa9091429e4141ad405a296f1bd960"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 52,
          "title": "אי־שוויון",
          "description": "פתרון אי־שוויונות, היפוך סימן בכפל ובחילוק בשלילי וייצוג הפתרון על ציר המספרים.",
          "group": "alg",
          "icon": "lt",
          "noamTopicId": "G8-T04",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T04",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-ine-02-r1",
              "label": "פתרון אי־שוויון ממעלה ראשונה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3de9d153f03a45a9937b717a590193cc",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t52-a-e-ms-20261117-ine-02-r1",
                  "nativeExportSha256": "cbac22620f5ca75b56f0f7023c6da721d08a0cdcc4583ab826e32f7f8784f3e1",
                  "pdfSha256": "37128fa7e31086824033afe803faba06830affda50e131d9aeff39853eb07f36",
                  "revision": 1,
                  "sourceSha256": "d9cee5b8113cef2bbbf5e43f83871cc9c64fe787c9ac80f004d32800f83ec1d5",
                  "worksheetId": "ms-g8-ine-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f3d9fbce56624504aa11393d7075d6f8",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t52-b-e-ms-20261117-ine-02-r1",
                  "nativeExportSha256": "d73ab4ac2bc4831db218223d9ff101d94d02af122fae7528a07714bf8687bf23",
                  "pdfSha256": "0fb5f0fe5fc835987f1ce8d5ed88a9195e2b3ecb30b3ccf1e480f60436aaeb6f",
                  "revision": 1,
                  "sourceSha256": "c90bca58ede8534fe5bbbaed5d2c8d2b2529c8d8f4fa92780fd4d6b9eff9b05c",
                  "worksheetId": "ms-g8-ine-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "f6305df3ca714857adae73d608f9c068",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t52-c-e-ms-20261117-ine-02-r1",
                  "nativeExportSha256": "6414f480d98f601b199f33934128b3247b282707733310f967a479756e0c6587",
                  "pdfSha256": "467bdf2fed331d508f3b7976005571e6ed892056cf6a11c3898f78154a369189",
                  "revision": 1,
                  "sourceSha256": "be37638db5120197698fd2ad3e8a2334fd06d20a7abde7cff1f76ef45c8941ce",
                  "worksheetId": "ms-g8-ine-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T79",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3de9d153f03a45a9937b717a590193cc",
                  "pb": "f3d9fbce56624504aa11393d7075d6f8",
                  "pc": "f6305df3ca714857adae73d608f9c068"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-ine-01-r1",
              "label": "אי־שוויון: פתרונות והצגה על ציר המספרים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "cb7a38ef2d2d494ca0bdf66e1ccb553b",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t52-a-e-ms-20261117-ine-01-r1",
                  "nativeExportSha256": "aadfdb9336ba2ff0fc16e5dfbf394b9d91f905d7259b78dadf5a74bc012455dc",
                  "pdfSha256": "6505aae6701ae59e2a034c9dbfd10ca2ff9f41a86afa2db772bdeeaa19eeed0d",
                  "revision": 1,
                  "sourceSha256": "bb75ffb83db52a29c824d2ee6139ef2c90655410d64e07d39f983c343a156e2c",
                  "worksheetId": "ms-g8-ine-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a9ba7290085f465886db52ab7275d4d7",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t52-b-e-ms-20261117-ine-01-r1",
                  "nativeExportSha256": "23be144835f41fde6ef891d25811595f49f614ffb1140493d19f39de5f0a92c6",
                  "pdfSha256": "a4d15d45878a29124379f81bcffe99a680fccdf0f1c332bccac37b34510eb8ad",
                  "revision": 1,
                  "sourceSha256": "7d5ec1e7c0b3643bfc1716fab64629398e8fb7f4ef2d48ddb27f02bf3964f8a0",
                  "worksheetId": "ms-g8-ine-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2452329a2569498e84ad314abde23ded",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t52-c-e-ms-20261117-ine-01-r1",
                  "nativeExportSha256": "de025fbf1952261767e6220971e41205901b7fc226561d70d6ce40231fcecfd9",
                  "pdfSha256": "a2bdebf5a44103f90420965ec48a24bfd9722c6d942a3e3c91320b7f967658a4",
                  "revision": 1,
                  "sourceSha256": "9088244c4963ea2b1743c2d61ad2aba5ea589776e8c8df4f6b2c9ad2f02478a7",
                  "worksheetId": "ms-g8-ine-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T80",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "cb7a38ef2d2d494ca0bdf66e1ccb553b",
                  "pb": "a9ba7290085f465886db52ab7275d4d7",
                  "pc": "2452329a2569498e84ad314abde23ded"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 53,
          "title": "אי־שוויון גרפי",
          "description": "קריאת פתרון אי־שוויון מתוך גרף, השוואה בין שני ישרים וסימון תחומי הפתרון.",
          "group": "alg",
          "icon": "cross2",
          "noamTopicId": "G8-T05",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T05",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-gin-01-r1",
              "label": "אי־שוויון גרפי · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "eb17c8c87785448b8b7c0f9b8b84a933",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t53-a-e-ms-20261122-g8-gin-01-r1",
                  "nativeExportSha256": "61f2b00b1438a0f529ff97cfcc7a698f008794cd1a0c4c1d65abfede6fca262f",
                  "pdfSha256": "b42307047c9659e6bbc37f4563db709bd057fdd3449f9ae69c3464faaf5342b1",
                  "revision": 1,
                  "sourceSha256": "899e49a76a0364bb454c564484dd3d7f61f867a9ff47b04b20f4da36cb6b49a5",
                  "worksheetId": "ms-g8-gin-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "6d52b3b71b5041eea65ed33fafc216fc",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t53-b-e-ms-20261122-g8-gin-01-r1",
                  "nativeExportSha256": "3ee76eead5719872e8c3b8f96cc8083f700d79e55d95fa160af01db5632e5af6",
                  "pdfSha256": "ac6726590f12dcf170eb0847b947a47b9da7e93d8748a8a0e678ff23859274f2",
                  "revision": 1,
                  "sourceSha256": "43026a56ec685bd84b4956ef55e70b5c8d58e1b3ddfe5a43a98b854e420df0dc",
                  "worksheetId": "ms-g8-gin-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "f9dad858865643edb05d3c028c84d191",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t53-c-e-ms-20261122-g8-gin-01-r1",
                  "nativeExportSha256": "e28d2b2b99e7e4e393fd64463a78b1c9aa2ea47924c2a1edc4fd9b8873e294e0",
                  "pdfSha256": "8a8924010a8adddea858871501355187462f4c890e1f5902828e99e590d03e87",
                  "revision": 1,
                  "sourceSha256": "26803875e3e7d3bd29b364fa6d34e45f993e4c87a1ad4647ea667db5dfa66649",
                  "worksheetId": "ms-g8-gin-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T139",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "eb17c8c87785448b8b7c0f9b8b84a933",
                  "pb": "6d52b3b71b5041eea65ed33fafc216fc",
                  "pc": "f9dad858865643edb05d3c028c84d191"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 54,
          "title": "פיתגורס במרחב",
          "description": "אלכסון תיבה, גובה בגופים ומרחקים במרחב בעזרת שימוש כפול בפיתגורס.",
          "group": "solid",
          "icon": "cube",
          "noamTopicId": "G8-T51",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T51",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261116-p3d-01-r1",
              "label": "משפט פיתגורס במרחב — תיבה, קובייה, מנסרה, חרוט וגליל · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "72aa12ad8cc14765b5d5e0b6b8f14d2d",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t54-a-e-ms-20261116-p3d-01-r1",
                  "nativeExportSha256": "3107c38cdb6704ac549007fe43e75793915d2bbef8f608a2a016b748f00b6a4b",
                  "pdfSha256": "3c1a868fb763de1b55e1979e5cca0188e92be0fb245b5aa25d1b37c455fb5320",
                  "revision": 1,
                  "sourceSha256": "8f585152d370d26b6422ad7002d6bea681bfebddc9efa645c7ca26b1e657dbe0",
                  "worksheetId": "ms-g8-p3d-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f28834f3cb914480a03d0ea1ece2b8de",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t54-b-e-ms-20261116-p3d-01-r1",
                  "nativeExportSha256": "529acf7462783c920d3d7589bb3956d3aa3fb60a39a997269827e20b2b5f9f9a",
                  "pdfSha256": "0607feb15c41a69e7b4f3d04bf975123bcc1a09f2f41212dc36229fedf8d1a77",
                  "revision": 1,
                  "sourceSha256": "4d8addf7e08bf95224dc8aa346b36b425770915434b0c9231d0130a7a6c67488",
                  "worksheetId": "ms-g8-p3d-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "7f03347f55494219ac80d1f98bda317b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t54-c-e-ms-20261116-p3d-01-r1",
                  "nativeExportSha256": "2a86dd7af878791031877720717d693b880a2b7f70c0c6ccd2364ec83bb70923",
                  "pdfSha256": "c0f0f305265db3dacf1ab2f93ca2ecc5b2811bf6c0adaf93f976c98628b31f5c",
                  "revision": 1,
                  "sourceSha256": "9c3f4fc6cf2fa6c11e6eb4ed40c5994af39d4292edcf1b062efa6de37c3ed666",
                  "worksheetId": "ms-g8-p3d-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T90",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "72aa12ad8cc14765b5d5e0b6b8f14d2d",
                  "pb": "f28834f3cb914480a03d0ea1ece2b8de",
                  "pc": "7f03347f55494219ac80d1f98bda317b"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 55,
          "title": "שילוב גאומטרי",
          "description": "שאלות המשלבות חפיפה, דמיון, פיתגורס וחישובי שטח בסרטוט אחד.",
          "group": "synth",
          "icon": "triangle",
          "noamTopicId": "G8-T55",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T55",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-cgi-01-r1",
              "label": "שילוב גאומטרי · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c51d8da764d442a1b4ad1a85143e2920",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t55-a-e-ms-20261122-g8-cgi-01-r1",
                  "nativeExportSha256": "5034cb96a41436c420a57fc736ee619d0cca9007825cd0de609fc5e6d054fd67",
                  "pdfSha256": "1a7ebd1b0f61077022700ebf9c663a774430f2c637123e1b7f6b172572b112f3",
                  "revision": 1,
                  "sourceSha256": "ed7cf8b3d825f42b01edb435b2afcea7932fa8d84cc15862b5f5e2a095c2356d",
                  "worksheetId": "ms-g8-cgi-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "8d39c6ac294a4e909cce85bd78293e6e",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t55-b-e-ms-20261122-g8-cgi-01-r1",
                  "nativeExportSha256": "1bfe3f64fdeea032365bc14b24edda68741bd5c0ee8860839b8700b4f4ab4ba9",
                  "pdfSha256": "a10e62c6730a46feff26a1d4c2faa584a1d0705b8b91e42882bafd4a492ce5d0",
                  "revision": 1,
                  "sourceSha256": "fa75c582f304ea4d690c5f452366dc87922c84cceac85938effc0dead8d6eb5d",
                  "worksheetId": "ms-g8-cgi-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "ab22ad97577045eaa9316268f82a9247",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t55-c-e-ms-20261122-g8-cgi-01-r1",
                  "nativeExportSha256": "962d95ef40c34acc9216261c05d5878e68e6f82bf46d1bc2b11669c38f8c5c40",
                  "pdfSha256": "182ef9d3daa4d4b4c80099dc679ddfb6b315f43c37901b22616dbd8aefd9207e",
                  "revision": 1,
                  "sourceSha256": "0bf01d8d5222e9c8a6152da6ffa4f2c1c6e515468de39edd5150a3b3ca28abc5",
                  "worksheetId": "ms-g8-cgi-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T153",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c51d8da764d442a1b4ad1a85143e2920",
                  "pb": "8d39c6ac294a4e909cce85bd78293e6e",
                  "pc": "ab22ad97577045eaa9316268f82a9247"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 56,
          "title": "העמקה — בעיות לא שגרתיות",
          "description": "בעיות חשיבה, אסטרטגיות פתרון, ספירה חכמה ושאלות אתגר.",
          "group": "deep",
          "icon": "bulb",
          "noamTopicId": "G8-T56",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T56",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g8-nrp-01-r1",
              "label": "בעיות לא שגרתיות לכיתה ח׳ · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b54d114575ca4b8c9370e9751a475d92",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t56-a-e-ms-20261123-g8-nrp-01-r1",
                  "nativeExportSha256": "852e433d73fc87768f84da39cf4d3746f54333934a28cb196f98c58a49309096",
                  "pdfSha256": "34d92406f6c0acd26d4db70e49f5d2dc021bcadb68c10386fafa10e84e5860a2",
                  "revision": 1,
                  "sourceSha256": "048800fc9d15cde8082f3e8b5a3e1ae54ae3a54757cbdee7dda93f14997e2047",
                  "worksheetId": "ms-g8-nrp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b489df5b0d2f4667a9c65a067ae43470",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t56-b-e-ms-20261123-g8-nrp-01-r1",
                  "nativeExportSha256": "38d47b8162ce7cde1ba7b85e7dcafa2c4b54eda020cd04653d62015bb8a6bf9e",
                  "pdfSha256": "454c468b51b0731967f88e954aba463ab9257ea1d2680e2cb9c54f4af093c9b4",
                  "revision": 1,
                  "sourceSha256": "76a31148f4105c96cb384214df1f091f16d63f25ede81e0cddddb4c68eaf7831",
                  "worksheetId": "ms-g8-nrp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "e6a467b7126a4d29ae9f1b3369e85de7",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t56-c-e-ms-20261123-g8-nrp-01-r1",
                  "nativeExportSha256": "a22bdb29014de1b950ace5cb2dd137fcd427f4933138521f054695f3cb5e3d4c",
                  "pdfSha256": "3fda795510127fa7298beb6562313affce240fe07cc25989aa002e860a18d563",
                  "revision": 1,
                  "sourceSha256": "3825de620c460380bd74d3d389410bfd1d5e641a29b8d7db5c6648cb7bfdc271",
                  "worksheetId": "ms-g8-nrp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T157",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b54d114575ca4b8c9370e9751a475d92",
                  "pb": "b489df5b0d2f4667a9c65a067ae43470",
                  "pc": "e6a467b7126a4d29ae9f1b3369e85de7"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 57,
          "title": "העמקה — חקר והכללה",
          "description": "חקר תבניות מספריות וגאומטריות, ניסוח השערה, בדיקה והכללה מנומקת.",
          "group": "deep",
          "icon": "flask",
          "noamTopicId": "G8-T57",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T57",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g8-inv-01-r1",
              "label": "חקר והכללה בכיתה ח׳ · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "a91231a6fc69420baec9ae6b92c1a0d0",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t57-a-e-ms-20261123-g8-inv-01-r1",
                  "pdfSha256": "6169f3309d3f54dda14a3d8c4cff64d58ad8ebd9d389009b79e786eda03e78ed",
                  "revision": 2,
                  "sourceSha256": "6aef715ba81387d5de0051c0be831fc91f1e6296a672e14294f2403f40375e1a",
                  "worksheetId": "ms-g8-inv-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "4268f6cae21c4189a21ad1bf2a596990",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t57-b-e-ms-20261123-g8-inv-01-r1",
                  "pdfSha256": "9d15d28b653f5548ef0a22db2b94c45c22a8f6a93708deb9f65ee6c4edef567f",
                  "revision": 1,
                  "sourceSha256": "4eff51efd9951384b13e091a9885cb9de9d55d09573959f69ef9e9bbcb6af2e3",
                  "worksheetId": "ms-g8-inv-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "40127794b7ab445c867466072c532a58",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t57-c-e-ms-20261123-g8-inv-01-r1",
                  "pdfSha256": "c205068b5c16de5ceacbd35fcab6c535160d69c04f322ad2a6eeea8b648fa7c3",
                  "revision": 1,
                  "sourceSha256": "d8db595ded3bf33ba1e90afbf87eb75194f7e6aa84ed00899d80b0722bf812b5",
                  "worksheetId": "ms-g8-inv-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T158",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "a91231a6fc69420baec9ae6b92c1a0d0",
                  "pb": "4268f6cae21c4189a21ad1bf2a596990",
                  "pc": "40127794b7ab445c867466072c532a58"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "eb383a127ffc3e0d9f8f0c38e9fa6b310a46bd981c9655c96f526c1098d64c2f",
                "independentReviewSha256": "47c008dcc31ed6bc9a84aa37cfd370f496da32e3ca293624aea752504e977d85",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 58,
          "title": "חזרה מסכמת",
          "description": "חזרה רוחבית על כל פרקי השנה עם שאלות משולבות מכל התחומים.",
          "group": "synth",
          "icon": "book",
          "noamTopicId": "G8-T58",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T58",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g8-sum-01-r1",
              "label": "חזרה מסכמת בכיתה ח׳ · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "a61ab73685f94063803f2d1caa689a98",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t58-a-e-ms-20261123-g8-sum-01-r1",
                  "pdfSha256": "1f07fb14b0717c928d336478499b1dd6cdb984ac0e337e86f19bd5851ccb69fe",
                  "revision": 1,
                  "sourceSha256": "75d3dd1d496938240f23e07e76dadf9b827af3802df430012958f11c40c4c09b",
                  "worksheetId": "ms-g8-sum-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "433068c8af4c49f19dfd8ea9075bb103",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t58-b-e-ms-20261123-g8-sum-01-r1",
                  "pdfSha256": "f7877cbf058488104a60590b66602a3d086d451ef3e3a70e6d8aa70ba5138dd3",
                  "revision": 1,
                  "sourceSha256": "2d9ccac3f65e0344c353f1626975d2f9dbcda908061d1750ba6eab2c8995ce2d",
                  "worksheetId": "ms-g8-sum-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "a9b4b2ce91f247c7892fe66964085b64",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t58-c-e-ms-20261123-g8-sum-01-r1",
                  "pdfSha256": "fae69062a9018b4e0e3c1c0ace7fc74be47a796affdfb2814a96f42011a9f5db",
                  "revision": 1,
                  "sourceSha256": "66d1cf90a1bf6f526b2287b2afbc3f3eaf134ceef77e469baa20dd2af41cd892",
                  "worksheetId": "ms-g8-sum-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T159",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "a61ab73685f94063803f2d1caa689a98",
                  "pb": "433068c8af4c49f19dfd8ea9075bb103",
                  "pc": "a9b4b2ce91f247c7892fe66964085b64"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "a94a90e00bb9d34e441d0dfabd92403a8195e2e5c5718edc12583a8a7722853b",
                "independentReviewSha256": "0ea972c09b6e545a6b78ed01869015eb69016bc332fe55ff0afaa48fcc581244",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 59,
          "title": "הערכה מסכמת",
          "description": "מבחן מסכם המשלב את נושאי השנה — אלגברה, פונקציות, נתונים וגאומטריה.",
          "group": "synth",
          "icon": "clipboard",
          "noamTopicId": "G8-T59",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T59",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g8-sas-01-r1",
              "label": "הערכה מסכמת בכיתה ח׳ · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "bf58be94c732486798feb00dff6a71dc",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t59-a-e-ms-20261123-g8-sas-01-r1",
                  "pdfSha256": "da2406b4e6463f263ddbd91b7d39a07015d7fa42ef3a066e30fadcffdb1fa820",
                  "revision": 1,
                  "sourceSha256": "9cb0e2bcab5154705116524640fea2f7ef18e2a4900d1443187c26558dc27b8b",
                  "worksheetId": "ms-g8-sas-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "5fc03f0704f84ac18898ad379b1d97d2",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t59-b-e-ms-20261123-g8-sas-01-r1",
                  "pdfSha256": "c4ce5e6a22dffd14f9796b9eb792ee9e74583043eeeb29dffef5ce94550ae226",
                  "revision": 1,
                  "sourceSha256": "32d55ff15b2954d95ab474970d0d752ba0a4a6ae5a0812520a82c09cd545f078",
                  "worksheetId": "ms-g8-sas-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "5d16d8f1b5c5464e969e594f0f1333d0",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t59-c-e-ms-20261123-g8-sas-01-r1",
                  "pdfSha256": "d7c813bebf6ddff9238ef60ed99eac03b99899a8ad68ceb329e9d4b0e3dffde5",
                  "revision": 1,
                  "sourceSha256": "832aa118f4bde82e38d61c46865c78579688615c3afdd86e6b306f38d7bfaa96",
                  "worksheetId": "ms-g8-sas-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T160",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "bf58be94c732486798feb00dff6a71dc",
                  "pb": "5fc03f0704f84ac18898ad379b1d97d2",
                  "pc": "5d16d8f1b5c5464e969e594f0f1333d0"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "894d8cb3d1af01f42626838a7f6d86830a58e42e102f6ce1dd5ae2feb6888c6d",
                "independentReviewSha256": "a8f4ba92e8577100b0643e0c63426a59bbbe469fbf2da17fe75b02b738e41b8e",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 60,
          "title": "אבחון סוף שנה",
          "description": "מיפוי מסכם של הידע לקראת המעבר לכיתה ט׳.",
          "group": "support",
          "icon": "magnify",
          "noamTopicId": "G8-T60",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T60",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g8-eyd-01-r1",
              "label": "אבחון סוף שנה בכיתה ח׳ · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "8e49af4fc1d3441882f46c8a9ad5105c",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t60-a-e-ms-20261123-g8-eyd-01-r1",
                  "pdfSha256": "c8ed02f9dd65fcc32ebe8aa32182633077918abe423c2d3778fa3cbcfa4c7f2e",
                  "revision": 1,
                  "sourceSha256": "be5440e2ba550e71c3d24e742b7a82bae614df42231cafb20475a52c688583b0",
                  "worksheetId": "ms-g8-eyd-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "460c7db38b144412a8e8292914c51fcb",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t60-b-e-ms-20261123-g8-eyd-01-r1",
                  "pdfSha256": "c9dabd00b2825cdf14e37e827babb8b70ee7d9b4de308931db91555cec2f87f7",
                  "revision": 1,
                  "sourceSha256": "2f128ccda7f491f18fd910a3c0c8b70bdf8f1f30bb1cc1bce08bb3a265204bd1",
                  "worksheetId": "ms-g8-eyd-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "f07d23875ebb4434832584c2e167e300",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t60-c-e-ms-20261123-g8-eyd-01-r1",
                  "pdfSha256": "65480b4d3c592208eb5f90b942cb5c1da7931dcee05c45d69dda0de463017885",
                  "revision": 1,
                  "sourceSha256": "66ac9c661d1ec9d5d283b483b700621a11a9a33fb0277f8ba9e6111a0d53161d",
                  "worksheetId": "ms-g8-eyd-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T161",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "8e49af4fc1d3441882f46c8a9ad5105c",
                  "pb": "460c7db38b144412a8e8292914c51fcb",
                  "pc": "f07d23875ebb4434832584c2e167e300"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "59b0c20370e30f9687dd95431830d674779fe467b4bf25261a71c7d271378dda",
                "independentReviewSha256": "062a4d021c7f6429b6ce639528cc6d51e5568fcbc17a89a485611bdc59d3baa4",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 61,
          "title": "אינטרפולציה ואקסטרפולציה",
          "description": "דף עבודה בשלוש רמות — לפי פריסת ההוראה תשפ״ז.",
          "group": "data",
          "icon": "star",
          "noamTopicId": "G8-T61",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T61",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-int-01-r1",
              "label": "אינטרפולציה ואקסטרפולציה מתוך מדידות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "be21a80fa34a4c2ea450778d5e5e877e",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t61-a-e-ms-20261117-int-01-r1",
                  "nativeExportSha256": "8a417f9599c9d5066b9903869ca155d4ff38d5acee93602f44e502b95a513745",
                  "pdfSha256": "55e712f84418b2bcf2cecb33557c185f8891295c27b4a6cfc9335cbb298bfb23",
                  "revision": 1,
                  "sourceSha256": "2221bcbd71dc3d7104378044c5364ead2d7634ba6c63ec108a342792394c6084",
                  "worksheetId": "ms-g8-int-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b8aef22e17ac4b6da111c62ca177cd61",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t61-b-e-ms-20261117-int-01-r1",
                  "nativeExportSha256": "f3f18e4ae1713566334276a27d800fcd5f590d3c97c9f6b3e9324b80fda8dd9e",
                  "pdfSha256": "7bc1831a5037db6e4cb16aed08ea9cc80e50f20539352081a7567ddb1a14fe04",
                  "revision": 1,
                  "sourceSha256": "642837da62723d30cfa39067af97fa03af21b3d4e3be7aaa4ae266f9ca009102",
                  "worksheetId": "ms-g8-int-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "79ca1ac0534f45d496139fdaf8ba5d6b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t61-c-e-ms-20261117-int-01-r1",
                  "nativeExportSha256": "0b4e593907639982d487659c4983a8764b84faa42c075c962fd1abafa6877827",
                  "pdfSha256": "b948568fd26696a1b372b8d5195ad5758bd01d11a572ed95afa951ee25d544ac",
                  "revision": 1,
                  "sourceSha256": "f616d6f998717d5545d7ac28c55ff37de82e62adbec1aa5fec42c4f395d09ea6",
                  "worksheetId": "ms-g8-int-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T69",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "be21a80fa34a4c2ea450778d5e5e877e",
                  "pb": "b8aef22e17ac4b6da111c62ca177cd61",
                  "pc": "79ca1ac0534f45d496139fdaf8ba5d6b"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 62,
          "title": "זוויות בין ישרים מקבילים",
          "description": "דף עבודה בשלוש רמות — לפי פריסת ההוראה תשפ״ז.",
          "group": "geo",
          "icon": "star",
          "noamTopicId": "G8-T62",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T62",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g8-pla-01-r1",
              "label": "זוויות בין ישרים מקבילים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "994605b7b6c34420843f0689d5198c15",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t62-a-e-ms-20261122-g8-pla-01-r1",
                  "nativeExportSha256": "7044f4bbd4b226c4073fdd73ca6925a824408117cb3d2a528e863fcc7a8374fe",
                  "pdfSha256": "9fc1a47c7b89dca4edf2be27c4918ea1e9fc11ef4600052c1ffbce37b55978cf",
                  "revision": 1,
                  "sourceSha256": "6b0a497a07d9bfbe719b0c507466007b3c8ac1b320bc78551b6ccf5cd226bc4e",
                  "worksheetId": "ms-g8-pla-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a860cbb099a84e6a9fe707dcb00691a5",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t62-b-e-ms-20261122-g8-pla-01-r1",
                  "nativeExportSha256": "d439591fd67ebd8ba6ca0afd5424ae0cc97e1a245aa2e742e0b73fc0c3e64124",
                  "pdfSha256": "3bdf951ad9664adf450ef5a2abf93d4a66b9ba84dcee3f557ac0b67c00eca64b",
                  "revision": 1,
                  "sourceSha256": "e80a79c57fbbf0cffeeea314770f2a456730d28aa1ff2f238294331df1623940",
                  "worksheetId": "ms-g8-pla-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "1f83adf894bf4c3885dc9f5e43a01544",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t62-c-e-ms-20261122-g8-pla-01-r1",
                  "nativeExportSha256": "5f54ed096c48854ac00ad931df8459d75cb3cdfeda22ea28c2c9f468abc5ab4d",
                  "pdfSha256": "b02d5a89f6ddeddab1d813565650a01e8d433b303f251f7ef429f16593499d23",
                  "revision": 1,
                  "sourceSha256": "ef74c0c5f347ddb141e2af884494a8964345e4f4aa32afe1299c91bd14bf26e9",
                  "worksheetId": "ms-g8-pla-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T137",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "994605b7b6c34420843f0689d5198c15",
                  "pb": "a860cbb099a84e6a9fe707dcb00691a5",
                  "pc": "1f83adf894bf4c3885dc9f5e43a01544"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 68,
          "title": "טרנספורמציות איזומטריות וצורות חופפות",
          "description": "הזזה, שיקוף וסיבוב במערכת צירים ובמישור: שמירת אורכים וזוויות, צורות חופפות, היקף, שטח ומשפט פיתגורס. קובצי PDF בשלוש רמות.",
          "group": "geo",
          "icon": "twotri",
          "publicationMode": "pdf-only",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "afaa5abcd06844629f6916203a910dce",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "3910adaab83f48698e496177a24a3416",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "4f585164428346d8972abf102c1f61a7",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 63,
          "title": "מעגל ועיגול — היקף ושטח",
          "description": "דף עבודה בשלוש רמות — לפי פריסת ההוראה תשפ״ז.",
          "group": "solid",
          "icon": "star",
          "noamTopicId": "G8-T63",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T63",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-crc-01-r1",
              "label": "המעגל: מיתר, סימטריה, סרטוט במחוגה, היחס בין היקף לקוטר ופריסת גליל · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "8f870a62f51046d586e986d13cc9eca4",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t63-a-e-ms-20261118-crc-01-r1",
                  "nativeExportSha256": "4e0593113a4b921a7fa713748190964e7e40d6cbb9359fbcf8e069a2c6b875b1",
                  "pdfSha256": "ab1622d884c51b50a1c84629d42e7eead38e189f12bbd1f5cfe5dcaad6d9473d",
                  "revision": 1,
                  "sourceSha256": "3a262af135cdda7709defed20b7ae7ea107eeef908b1998dd253ef560da8a3f4",
                  "worksheetId": "ms-g8-crc-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "99fbab053f68433ab53fc1337b376902",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t63-b-e-ms-20261118-crc-01-r1",
                  "nativeExportSha256": "73bee7ec1c89b05fc039d0e66454d282c2421870d0b86fbb09d36ce8171c2beb",
                  "pdfSha256": "57e27aa344bfbc54fd0a4dc0a74b251bf4d369727af4cd1e8fe90a4d615e2371",
                  "revision": 1,
                  "sourceSha256": "c8729aa44ed41a6bfc179edccc0a05930cbea8e49c32d259648a1633248dca58",
                  "worksheetId": "ms-g8-crc-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "72b43b4531bd4f6caf72cc4901772981",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t63-c-e-ms-20261118-crc-01-r1",
                  "nativeExportSha256": "c95e2ddae50c5588dcdb9ebe9fd3180a8eb187afba1fdd58f0b46df3ad6498b9",
                  "pdfSha256": "bca7536adc6e6ee7628ebce90ca4866b87388136ffd80701f74436af826f45e4",
                  "revision": 1,
                  "sourceSha256": "982bdf7f1a1b852278767428a7015900ef6477474f11a4e22fc42b062c8b54d3",
                  "worksheetId": "ms-g8-crc-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T101",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "8f870a62f51046d586e986d13cc9eca4",
                  "pb": "99fbab053f68433ab53fc1337b376902",
                  "pc": "72b43b4531bd4f6caf72cc4901772981"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 64,
          "title": "משימת הערכה 1",
          "description": "דף עבודה בשלוש רמות — לפי פריסת ההוראה תשפ״ז.",
          "group": "synth",
          "icon": "star",
          "noamTopicId": "G8-T64",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T64",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g8-ast-01-r1",
              "label": "תרגול לקראת משימת ההערכה הראשונה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "0e3a2b2eaffd49639e71a01b122f17ff",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t64-a-e-ms-20261123-g8-ast-01-r1",
                  "pdfSha256": "cef4c6eaff334fd5873fe019fb14d60aa5fb4b785e46ae2cf7bac36dbaa42d1f",
                  "revision": 1,
                  "sourceSha256": "d2da5f66a2f9f32a3743901d8fe9873a152f95b5f803b6d1c4b202fa6a033ce2",
                  "worksheetId": "ms-g8-ast-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a679bd44f394423eb1fadd41a06191c7",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t64-b-e-ms-20261123-g8-ast-01-r1",
                  "pdfSha256": "1ae0c8c61e6633cf64617e7b9700c9d2bcbfc3df8fc9a2779918e3a81bb59958",
                  "revision": 1,
                  "sourceSha256": "94e35a75f94dd06b39b04b4abaa9ae5d0b57680075775c851101df7ab5e85255",
                  "worksheetId": "ms-g8-ast-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c5a9e3d468d5498bbf13b4e8d20320d1",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t64-c-e-ms-20261123-g8-ast-01-r1",
                  "pdfSha256": "d82b1bc7381e4a2405c4fce735d20c9ab10c1a9c38cc6fbc11a2a253f9df3363",
                  "revision": 1,
                  "sourceSha256": "ea227a9ccce5f35da4bf0afbe555e94154bbd8dfa222c2126bdf904472564379",
                  "worksheetId": "ms-g8-ast-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T162",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "0e3a2b2eaffd49639e71a01b122f17ff",
                  "pb": "a679bd44f394423eb1fadd41a06191c7",
                  "pc": "c5a9e3d468d5498bbf13b4e8d20320d1"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "ec9b1ae72ad77da8310bbd944b90485f7a45d73bd27bdf377037065e37fa015a",
                "independentReviewSha256": "c1bb137a16344447c5ffd4cb1c476d7d26ad81a21df5598833c3e63a2543dc39",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 66,
          "title": "שני מקורות מידע",
          "description": "השוואה ושילוב של נתונים משני מקורות מידע.",
          "group": "data",
          "icon": "table",
          "noamTopicId": "G8-T66",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G8-T66",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-dat-02-r1",
              "label": "השוואה ושילוב של שני מקורות נתונים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "9a0910f39e494fd18838681f78b9937a",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g8-t66-a-e-ms-20261117-dat-02-r1",
                  "nativeExportSha256": "3c713688489bdb23199fe658bb4d344cc39a88e0c5b084e269fcb1271cdbd05f",
                  "pdfSha256": "d42fccba7532f8133ffbad59858e36374310a13c5bae05219fec1db8fd492444",
                  "revision": 1,
                  "sourceSha256": "079b180d2625b5009669d08762d5adb0711f3ea5bc2108cd8ccca6b48853dbc8",
                  "worksheetId": "ms-g8-dat-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "e920c6c108bb4c2e8b3b096f6bbdcbab",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g8-t66-b-e-ms-20261117-dat-02-r1",
                  "nativeExportSha256": "1e6902362e734b05b31a422fb3d51bea9a5c278732d37ca4c29571857c2dab01",
                  "pdfSha256": "8dd9611a2e1d901ac229b24f13f6639b5a280ece5d52e54cce6180bfb28d355c",
                  "revision": 1,
                  "sourceSha256": "836504623095c49f003eb2ace84259e937695052d54094f651c6277309d7d90e",
                  "worksheetId": "ms-g8-dat-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "b4558ba9a8ed46269633ab777436f531",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g8-t66-c-e-ms-20261117-dat-02-r1",
                  "nativeExportSha256": "526f9e497fafb3678b67384c36a5a076a5007b2df5ae84dceb74915f965f7b43",
                  "pdfSha256": "ec3f6a1f95951a2eb93ba8b9334d3f183948fc11c41551c6809ec1e81b2db2fe",
                  "revision": 1,
                  "sourceSha256": "cf1938b90e1cc9dbff79cfdb4fa608bb89f99e838d28bc335955b96d55b1d9ba",
                  "worksheetId": "ms-g8-dat-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G8-T97",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "9a0910f39e494fd18838681f78b9937a",
                  "pb": "e920c6c108bb4c2e8b3b096f6bbdcbab",
                  "pc": "b4558ba9a8ed46269633ab777436f531"
                }
              },
              "status": "published"
            }
          ]
        }
      ]
    },
    {
      "grade": 9,
      "label": "כיתה ט׳",
      "emoji": "🎯",
      "groups": [
        {
          "key": "alg",
          "label": "אלגברה",
          "reducedProgram": false
        },
        {
          "key": "fun",
          "label": "פונקציות וגרפים",
          "reducedProgram": false
        },
        {
          "key": "geopar",
          "label": "גיאומטריה — ישרים מקבילים וזוויות",
          "reducedProgram": false
        },
        {
          "key": "geo",
          "label": "גיאומטריה — מרובעים ומשולשים",
          "reducedProgram": false
        },
        {
          "key": "spiral",
          "label": "גיאומטריה — חזרה והעמקה לקראת התיכון",
          "reducedProgram": false
        },
        {
          "key": "stat",
          "label": "בעיות, סטטיסטיקה והסתברות",
          "reducedProgram": false
        },
        {
          "key": "bridge",
          "label": "מעבר לחטיבה העליונה",
          "reducedProgram": false
        },
        {
          "key": "r9sep",
          "label": "ספטמבר",
          "reducedProgram": true
        },
        {
          "key": "r9oct",
          "label": "אוקטובר",
          "reducedProgram": true
        },
        {
          "key": "r9nov",
          "label": "נובמבר",
          "reducedProgram": true
        },
        {
          "key": "r9jan",
          "label": "ינואר",
          "reducedProgram": true
        }
      ],
      "topics": [
        {
          "id": 1,
          "title": "חוק הפילוג המורחב",
          "description": "פתיחת מכפלת סוגריים, כינוס איברים, פישוט ביטויים, פתרון משוואות, זהויות ובעיות יישומיות.",
          "group": "alg",
          "icon": "branch",
          "noamTopicId": "G9-T02",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T02",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-ext-01-r1",
              "label": "חוק הפילוג המורחב: פישוט, משוואות והשוואת שטחים — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c915f782c63d4e10ab1e38589ca0b199",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t1-a-e-ms-20261115-ext-01-r1",
                  "nativeExportSha256": "d30eebdb60aad198614ce0f09a3db765483275bd972268ba44ce1d1340b6c6fc",
                  "pdfSha256": "9e71f6fd6afe00347eb4e48e9bf18409fa367585db35c499e1770db565b710e8",
                  "ramzi": {
                    "canonicalSourceSha256": "32ac88dbcf6977de21da1159d85324c8958479f58e997b5cbbaa91271b068ba4",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "567ed6bea1b20c1a9f6832af62459431bae5e513e5269009885ade60928b6722",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-ext-01-r1.json",
                    "manifestSha256": "1bb4497bdd34906bba96107c1d376d38cee88aa54913ab3ae208b12868777db9",
                    "nativeExportSha256": "d30eebdb60aad198614ce0f09a3db765483275bd972268ba44ce1d1340b6c6fc",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "d30eebdb60aad198614ce0f09a3db765483275bd972268ba44ce1d1340b6c6fc",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "8f09034ac41597269f259bfcc4093ac545aace664070376ee592982d5b4bcc0e"
                  },
                  "revision": 1,
                  "sourceSha256": "32ac88dbcf6977de21da1159d85324c8958479f58e997b5cbbaa91271b068ba4",
                  "worksheetId": "ms-g9-ext-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "8dac449d76c840a18a8bb6bf9b3679ab",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t1-b-e-ms-20261115-ext-01-r1",
                  "nativeExportSha256": "c0f8d39f8363d75c5f1c71e88cdfe9a9851abe70808eecb4a0abe31e06d82006",
                  "pdfSha256": "6f7988e31ccce6e72c84b7086ff155c2f108f13f6223b211653b377461c01bf6",
                  "ramzi": {
                    "canonicalSourceSha256": "779741b2684ed5603eb3e408c41c633a1c9351d3394af1c57a72a0ad5c332eb1",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "567ed6bea1b20c1a9f6832af62459431bae5e513e5269009885ade60928b6722",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-ext-01-r1.json",
                    "manifestSha256": "cf98f994951a642c6d55d6d29697f83a321ce4d0c9108c14eb115af17a4ad0fa",
                    "nativeExportSha256": "c0f8d39f8363d75c5f1c71e88cdfe9a9851abe70808eecb4a0abe31e06d82006",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "c0f8d39f8363d75c5f1c71e88cdfe9a9851abe70808eecb4a0abe31e06d82006",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "8f09034ac41597269f259bfcc4093ac545aace664070376ee592982d5b4bcc0e"
                  },
                  "revision": 1,
                  "sourceSha256": "779741b2684ed5603eb3e408c41c633a1c9351d3394af1c57a72a0ad5c332eb1",
                  "worksheetId": "ms-g9-ext-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "6e2117181a8e43cfb8a8d5afaad21ab5",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t1-c-e-ms-20261115-ext-01-r1",
                  "nativeExportSha256": "b959c0ad5a5fb8d2afe61a7631d3309f5eff52cb2d0e45a6849ab4e051fb9686",
                  "pdfSha256": "2ea4258eba9af1f31a8a04cde0e5102a4e97facc74bdadb3b6b62405b9f57dc9",
                  "ramzi": {
                    "canonicalSourceSha256": "5f8774d3f2f2430c2654dcb5ef5b98848d2af4309fc2b2948c5199643111a4ec",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "567ed6bea1b20c1a9f6832af62459431bae5e513e5269009885ade60928b6722",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-ext-01-r1.json",
                    "manifestSha256": "36ad72a1960c00e9a28fe0365aabacd8c27997b286ceb91780ba615c8440504d",
                    "nativeExportSha256": "b959c0ad5a5fb8d2afe61a7631d3309f5eff52cb2d0e45a6849ab4e051fb9686",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "b959c0ad5a5fb8d2afe61a7631d3309f5eff52cb2d0e45a6849ab4e051fb9686",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "8f09034ac41597269f259bfcc4093ac545aace664070376ee592982d5b4bcc0e"
                  },
                  "revision": 1,
                  "sourceSha256": "5f8774d3f2f2430c2654dcb5ef5b98848d2af4309fc2b2948c5199643111a4ec",
                  "worksheetId": "ms-g9-ext-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T70",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c915f782c63d4e10ab1e38589ca0b199",
                  "pb": "8dac449d76c840a18a8bb6bf9b3679ab",
                  "pc": "6e2117181a8e43cfb8a8d5afaad21ab5"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-dis-01-r1",
              "label": "ט׳ מצומצמת · חוק הפילוג ופישוט ביטויים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ee0d4dd0533b40a19e17386af8eb696d",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t1-a-e-ms-20261117-dis-01-r1",
                  "nativeExportSha256": "64a500e2e8e23caf32f5abf02b507b4ede498e19518e1befa146e0ab3c17ff64",
                  "pdfSha256": "afadfcceb2aebc1c6b26745c682de3bcc98d0aa42c8ccd6ab3633b02880792c3",
                  "revision": 1,
                  "sourceSha256": "652ca74f8699da90e3c1d9d083f2fe82fb48f4b74c140d007bc9a15dbf5b95a5",
                  "worksheetId": "ms-g9-dis-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "14733102c72e4181a70fca521b03de33",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t1-b-e-ms-20261117-dis-01-r1",
                  "nativeExportSha256": "77c1c94b43977d03cde988f6951b0a9f9f9096834d528137ae05ed34e9a3e019",
                  "pdfSha256": "355037762e9367e7f22af5f74a085417ed49c18cb465b47693125e8ae94dbfee",
                  "revision": 1,
                  "sourceSha256": "95725a91df52dbdf84eda3d01adbf75fb265dd9f1c539874c5c7b43f91e6b68c",
                  "worksheetId": "ms-g9-dis-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "fd98c6b97b67462ead004e3ee3e7382b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t1-c-e-ms-20261117-dis-01-r1",
                  "nativeExportSha256": "2bd0cda4972357c70746e866047012bf2918353594480937ec2bc0007ace7f22",
                  "pdfSha256": "cfb2eaa4548659ebfd6ef606e065dd15f89bfcbcdd3389b2e615f4b392f9ca73",
                  "revision": 1,
                  "sourceSha256": "c20daff24c7e3a7037f1a0e871ef326f28be188a0f1f8ee35a656c6246bfef6c",
                  "worksheetId": "ms-g9-dis-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T67",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ee0d4dd0533b40a19e17386af8eb696d",
                  "pb": "14733102c72e4181a70fca521b03de33",
                  "pc": "fd98c6b97b67462ead004e3ee3e7382b"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-eqd-01-r1",
              "label": "ט׳ מצומצמת · משוואות בעזרת חוק הפילוג · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "04049669705e4accba05aacc57da85ac",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t1-a-e-ms-20261117-eqd-01-r1",
                  "nativeExportSha256": "0fa897121317cab9b0fc893bdbcf4f75f91772deb79b73f1c11eaf404bbee123",
                  "pdfSha256": "a4c12a8d3aa48ba64cf75afdec8821fee4130c9e1e4b9489243b69d69d48abe3",
                  "revision": 1,
                  "sourceSha256": "234cdc5ea3eb73dfa4825517575ce2a9748d95ede7c40a02aaa5431748ada5f2",
                  "worksheetId": "ms-g9-eqd-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f67c9eadb024400db0a4e1c5f838d7f5",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t1-b-e-ms-20261117-eqd-01-r1",
                  "nativeExportSha256": "e07ec74833fa68e80826dd29464fa45559179484bbe2ab6ce7bccc844bb16a41",
                  "pdfSha256": "3b6c524850e2efa4e40414bd4ba0928214fed408edc338bf63785841a4865ec2",
                  "revision": 1,
                  "sourceSha256": "85c61e860afc618d4616b35f7960657e602474a77bd302810862eb6ee19c36cd",
                  "worksheetId": "ms-g9-eqd-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c2c9ce16e9b54f0d8a84a9f56ed55662",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t1-c-e-ms-20261117-eqd-01-r1",
                  "nativeExportSha256": "3a95269a6ee7b4a93e73c6fd76b910768c45cb18a8fe32de8ffbb476289a29c5",
                  "pdfSha256": "2367a1e7e5812498ef78b944b96b0a156e956ea18964a64fadfa831383784a7a",
                  "revision": 1,
                  "sourceSha256": "a9b34b64630dc57d66a7bb6f72b8da75ead3a6eea79bc61d9b6e3dafa56ff90c",
                  "worksheetId": "ms-g9-eqd-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T68",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "04049669705e4accba05aacc57da85ac",
                  "pb": "f67c9eadb024400db0a4e1c5f838d7f5",
                  "pc": "c2c9ce16e9b54f0d8a84a9f56ed55662"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 44,
          "title": "דו־איבר בריבוע",
          "description": "דפי עבודה לכיתה ט׳ בריבוע סכום וריבוע הפרש: נוסחאות הכפל המקוצר, פתיחת סוגריים ופישוט ביטויים. רמה א׳, רמה ב׳ ומצוינות.",
          "group": "alg",
          "icon": "power",
          "noamTopicId": "G9-T44",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T44",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-sml-01-r1",
              "label": "נוסחאות הכפל המקוצר: ריבוע סכום והפרש והפרש ריבועים — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c6360174b8264607aaa768f9f029262a",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t44-a-e-ms-20261115-sml-01-r1",
                  "nativeExportSha256": "8599ccfec1cf34e50a5f5e61f6aff8b6ff7c9c5da8a41274679ba8cd511654f9",
                  "pdfSha256": "226ffeeecba617eeaf655fc770392e6acb54d9174a9b716e17509ada4e79f61e",
                  "ramzi": {
                    "canonicalSourceSha256": "82aac4fe78a03628526de6f04146dbfab7775dcaff5f8476f591d7684ed10746",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "d9c7820f00449b2c52cdb38137b2f0f431dd5126dce97952bb71e2cc9fd62d51",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-sml-01-r1.json",
                    "manifestSha256": "486bc1d1ec2ad7aa64d029b33cd069d5d3bc7d2967390b959c7f6533fa3dab75",
                    "nativeExportSha256": "8599ccfec1cf34e50a5f5e61f6aff8b6ff7c9c5da8a41274679ba8cd511654f9",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "8599ccfec1cf34e50a5f5e61f6aff8b6ff7c9c5da8a41274679ba8cd511654f9",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "420edcde7eee75c18807e6524f2421f4a7812ac4403be5fcbba3e76bc6ea60ec"
                  },
                  "revision": 1,
                  "sourceSha256": "82aac4fe78a03628526de6f04146dbfab7775dcaff5f8476f591d7684ed10746",
                  "worksheetId": "ms-g9-sml-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "8e8ecb6ff6cb4033bc442cd891a17515",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t44-b-e-ms-20261115-sml-01-r1",
                  "nativeExportSha256": "479ab745650a1f09950dad92eba75f5bbd88ae84d8100c2e890cbe661a1e7c19",
                  "pdfSha256": "ab4dc4d8f9a0c74816762b93e215a11bd53a717c188351c483a9ffa43b3d6888",
                  "ramzi": {
                    "canonicalSourceSha256": "0bf302b700fdf7c7f14f794a84cb278f66503795a2c1a7542d1a870a760b768b",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "d9c7820f00449b2c52cdb38137b2f0f431dd5126dce97952bb71e2cc9fd62d51",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-sml-01-r1.json",
                    "manifestSha256": "8a5f8f33931730a86e017056c546b30e41a7b10e140f90bfb842bc7f8de04f6f",
                    "nativeExportSha256": "479ab745650a1f09950dad92eba75f5bbd88ae84d8100c2e890cbe661a1e7c19",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "479ab745650a1f09950dad92eba75f5bbd88ae84d8100c2e890cbe661a1e7c19",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "420edcde7eee75c18807e6524f2421f4a7812ac4403be5fcbba3e76bc6ea60ec"
                  },
                  "revision": 1,
                  "sourceSha256": "0bf302b700fdf7c7f14f794a84cb278f66503795a2c1a7542d1a870a760b768b",
                  "worksheetId": "ms-g9-sml-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "00de21b0dd8e4c24bcc91b6a703a3be4",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t44-c-e-ms-20261115-sml-01-r1",
                  "nativeExportSha256": "975cf7f280f103f69072f49f8e90728f7be20b42659c93069aee2aee6bd33622",
                  "pdfSha256": "2597b4d8c394a74ac265bd2433bc8137d9b06545ba08e88604d60129a6a413e2",
                  "ramzi": {
                    "canonicalSourceSha256": "f14c0746f6d3c2dfce1a286dd0081a47641621ccac67b8d644bd52034d8e1f68",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "d9c7820f00449b2c52cdb38137b2f0f431dd5126dce97952bb71e2cc9fd62d51",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-sml-01-r1.json",
                    "manifestSha256": "847771b23cdc8d8e983569bfecf5e02bc32649147da8f6b0ab7ccfc245744ddc",
                    "nativeExportSha256": "975cf7f280f103f69072f49f8e90728f7be20b42659c93069aee2aee6bd33622",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "975cf7f280f103f69072f49f8e90728f7be20b42659c93069aee2aee6bd33622",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "420edcde7eee75c18807e6524f2421f4a7812ac4403be5fcbba3e76bc6ea60ec"
                  },
                  "revision": 1,
                  "sourceSha256": "f14c0746f6d3c2dfce1a286dd0081a47641621ccac67b8d644bd52034d8e1f68",
                  "worksheetId": "ms-g9-sml-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T71",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c6360174b8264607aaa768f9f029262a",
                  "pb": "8e8ecb6ff6cb4033bc442cd891a17515",
                  "pc": "00de21b0dd8e4c24bcc91b6a703a3be4"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 45,
          "title": "הפרש ריבועים",
          "description": "דפי עבודה לכיתה ט׳ בזיהוי הפרש ריבועים, פירוק לגורמים ובמכפלת סכום והפרש, עם תרגול מדורג ברמה א׳, רמה ב׳ ומצוינות.",
          "group": "alg",
          "icon": "factor",
          "noamTopicId": "G9-T45",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T45",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261121-dos-01-r1",
              "label": "הפרש ריבועים: זיהוי, פירוק וכפל · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c85df46d489745bdb9952848ee80b4b1",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t45-a-e-ms-20261121-dos-01-r1",
                  "nativeExportSha256": "7958e3dde8e608429150f1af827724c29f9ab949a70448329167fd4d3ab54c22",
                  "pdfSha256": "afac1fec8863c8236099e59c06357d40b18216582ba952a2ae16b14b737e3c4b",
                  "revision": 1,
                  "sourceSha256": "edcaf13143c27a14ea0600ecdf7f11d87a557d056369caadb43da4e58aa80517",
                  "worksheetId": "ms-g9-dos-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "e57535cfc0ea4fef8dc2dddbf0723ddf",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t45-b-e-ms-20261121-dos-01-r1",
                  "nativeExportSha256": "81e76b96605cdb37fc903435f5ae76c6368ddc4e335b4923965a11e319647080",
                  "pdfSha256": "8c2857105d1c0027928bb982d207f8cff3fd909a95bc220a1635216b3fef30a9",
                  "revision": 1,
                  "sourceSha256": "8adee35d8b9894a2ae2d416a14b2c7748db82d092b7d9def42ff5e47f6c24635",
                  "worksheetId": "ms-g9-dos-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "1e15d9a0147b439180b7b7a04f4b2ba7",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t45-c-e-ms-20261121-dos-01-r1",
                  "nativeExportSha256": "3a9febe580659e92ef9c5057590b9773dd69aefaf7e277d66a123195d3814aac",
                  "pdfSha256": "07fc670dc6344fb38067373a902ac5894f135de5a834cb70eec0475ca5acf6b0",
                  "revision": 1,
                  "sourceSha256": "c3e92b0d7990a838c84f15645b140dc1dc610da6170e130b6d3856b6caa0065b",
                  "worksheetId": "ms-g9-dos-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T120",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c85df46d489745bdb9952848ee80b4b1",
                  "pb": "e57535cfc0ea4fef8dc2dddbf0723ddf",
                  "pc": "1e15d9a0147b439180b7b7a04f4b2ba7"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 2,
          "title": "פירוק לגורמים",
          "description": "גורם משותף, נוסחאות כפל מקוצר, הפרש ריבועים, טרינום, קיבוץ ושילוב בין שיטות, משוואות ושברים אלגבריים.",
          "group": "alg",
          "icon": "factor",
          "noamTopicId": "G9-T03",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T03",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-fac-01-r1",
              "label": "פירוק לגורמים ופתרון משוואות ריבועיות בסיסיות — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "2d4ba0fc410d4aadb67c9a2caa548b02",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t2-a-e-ms-20261115-fac-01-r1",
                  "nativeExportSha256": "516cb93b598e70c29baa121887f2b9995dabeeac9899b31daba8593ca5bea2cd",
                  "pdfSha256": "91cef40f14474fde848c8ed3af30fda5952e00c8a9bc423fc9091c5614569725",
                  "ramzi": {
                    "canonicalSourceSha256": "6c5e8dfdc043a94b2bd1810b4dbde97cd9435b7cdcacb095612ed13db5256f78",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "ae9490819782f1f17c73a05e6ce0f929ed98663f0cdfbf48dd4eb1c6a87e1821",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-fac-01-r1.json",
                    "manifestSha256": "afa2bfc2a1947df41415f1b881ae13ca3a2344e5af6922e69f4beb38056c3119",
                    "nativeExportSha256": "516cb93b598e70c29baa121887f2b9995dabeeac9899b31daba8593ca5bea2cd",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "516cb93b598e70c29baa121887f2b9995dabeeac9899b31daba8593ca5bea2cd",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "e311648ffcbfc2e277a14356413c383e0be19cab9e06b500ea9b2dd67211931c"
                  },
                  "revision": 1,
                  "sourceSha256": "6c5e8dfdc043a94b2bd1810b4dbde97cd9435b7cdcacb095612ed13db5256f78",
                  "worksheetId": "ms-g9-fac-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "0b462c30ee8844c5b4d131c84ba73b4d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t2-b-e-ms-20261115-fac-01-r1",
                  "nativeExportSha256": "9032f33650a4b4b679a0308c1643f70c16e698d578e3502318ea1f302cc99abe",
                  "pdfSha256": "12b488b679e8caab336a07dd8e1b8be01ce1a978ab1e8a435fe36bbe46fe73be",
                  "ramzi": {
                    "canonicalSourceSha256": "57ec37368b518ab1e1e1e7311970a3c342229c7d4820a87cdc1df5dfc390c7de",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "ae9490819782f1f17c73a05e6ce0f929ed98663f0cdfbf48dd4eb1c6a87e1821",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-fac-01-r1.json",
                    "manifestSha256": "a2e7a7545d48d478df03797d0bf90fbc172fd1afe1af7f2955fec1d19c178a37",
                    "nativeExportSha256": "9032f33650a4b4b679a0308c1643f70c16e698d578e3502318ea1f302cc99abe",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "9032f33650a4b4b679a0308c1643f70c16e698d578e3502318ea1f302cc99abe",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "e311648ffcbfc2e277a14356413c383e0be19cab9e06b500ea9b2dd67211931c"
                  },
                  "revision": 1,
                  "sourceSha256": "57ec37368b518ab1e1e1e7311970a3c342229c7d4820a87cdc1df5dfc390c7de",
                  "worksheetId": "ms-g9-fac-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "7480f758805b4ae9aea2cc4bcc57100a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t2-c-e-ms-20261115-fac-01-r1",
                  "nativeExportSha256": "585e043032618e705b1e13844d196e08992b1bf9419c47daa21cf09d7e0c4b82",
                  "pdfSha256": "d36ee58b1ef7a0d8d56ad12c83ac67f9f412c2602635d23c912e9320bab76ae1",
                  "ramzi": {
                    "canonicalSourceSha256": "44aacfb1a5e751b245669a047eba49b4c8eb31795bc983bd43da43ba14068ff3",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "ae9490819782f1f17c73a05e6ce0f929ed98663f0cdfbf48dd4eb1c6a87e1821",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-fac-01-r1.json",
                    "manifestSha256": "ec1aabb32f8e2a6906900a3ea521f9aee45f85c857bb4ebb33bffcdc665c929a",
                    "nativeExportSha256": "585e043032618e705b1e13844d196e08992b1bf9419c47daa21cf09d7e0c4b82",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "585e043032618e705b1e13844d196e08992b1bf9419c47daa21cf09d7e0c4b82",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "e311648ffcbfc2e277a14356413c383e0be19cab9e06b500ea9b2dd67211931c"
                  },
                  "revision": 1,
                  "sourceSha256": "44aacfb1a5e751b245669a047eba49b4c8eb31795bc983bd43da43ba14068ff3",
                  "worksheetId": "ms-g9-fac-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T87",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "2d4ba0fc410d4aadb67c9a2caa548b02",
                  "pb": "0b462c30ee8844c5b4d131c84ba73b4d",
                  "pc": "7480f758805b4ae9aea2cc4bcc57100a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 41,
          "title": "פירוק לגורמים 1 — הוצאת גורם משותף",
          "description": "זיהוי גורם משותף והוצאתו מחוץ לסוגריים, ותרגול פירוק לגורמים.",
          "group": "alg",
          "icon": "factor",
          "parent": 2,
          "noamTopicId": "G9-T41",
          "levels": [
            {
              "key": "a",
              "label": "גורם משותף · רמה א׳",
              "pdfId": "3f9546987fea4b9aa4294249ea017278",
              "labelSource": "topic.aLabel"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": "G9-T41",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {
              "pa": "3f9546987fea4b9aa4294249ea017278"
            }
          }
        },
        {
          "id": 42,
          "title": "פירוק לגורמים 2 — נוסחאות הכפל המקוצר וטרינום",
          "description": "פירוק לגורמים בעזרת נוסחאות הכפל המקוצר וטרינום, ובחירת השיטה המתאימה.",
          "group": "alg",
          "icon": "factor",
          "parent": 2,
          "noamTopicId": "G9-T42",
          "levels": [
            {
              "key": "a",
              "label": "כפל מקוצר וטרינום · רמה א׳",
              "pdfId": "3329215ba8e24999b3522228011baae2",
              "labelSource": "topic.aLabel"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": "G9-T42",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {
              "pa": "3329215ba8e24999b3522228011baae2"
            }
          }
        },
        {
          "id": 43,
          "title": "פירוק לגורמים 3 — פירוק מלא, משוואות ושברים אלגבריים",
          "description": "תרגול מצוינות בשילוב שיטות פירוק לגורמים, פתרון משוואות ועבודה עם שברים אלגבריים.",
          "group": "alg",
          "icon": "factor",
          "parent": 2,
          "noamTopicId": "G9-T43",
          "levels": [
            {
              "key": "c",
              "label": "פירוק מלא ומשוואות · רמת מצוינות",
              "pdfId": "9764420460f84628acbffb2ea2ee53a5",
              "labelSource": "topic.cLabel"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": "G9-T43",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {
              "pc": "9764420460f84628acbffb2ea2ee53a5"
            }
          }
        },
        {
          "id": 3,
          "title": "צמצום שברים אלגבריים",
          "description": "פירוק לגורמים של מונה ומכנה, תחום הגדרה, צמצום שברים עם נוסחאות כפל מקוצר וטרינומים.",
          "group": "alg",
          "icon": "frac",
          "noamTopicId": "G9-T04",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T04",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-afr-01-r1",
              "label": "שברים אלגבריים: תחום הצבה, צמצום, כפל וחילוק — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "7ed50f3d7f8145acad25939beaabc293",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t3-a-e-ms-20261115-afr-01-r1",
                  "nativeExportSha256": "729de8daeb3b1ba33f6e4f1e398e56cd17cf401547dcf3c9c198d0c6a5d7378c",
                  "pdfSha256": "369d853654e2cb74f7730afded5e1e4451317bf1febaa843707b555368ec6775",
                  "ramzi": {
                    "canonicalSourceSha256": "b0fca1c7deaf5489242a85f6473abd15a3150ccb3ad90708416f13363d9400a6",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "aac7c117cbf7b8cdc0118e5cd7564d070cacc6d27f6975a94146723dfd23c03f",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-afr-01-r1.json",
                    "manifestSha256": "8a1d206538e4a70c71fbd23d5994ff4f6731052f65906079107e3e23023e2293",
                    "nativeExportSha256": "729de8daeb3b1ba33f6e4f1e398e56cd17cf401547dcf3c9c198d0c6a5d7378c",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "729de8daeb3b1ba33f6e4f1e398e56cd17cf401547dcf3c9c198d0c6a5d7378c",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "d9701384069eb511d8045f42246304870b1149fbbdc5a28d6b5d4c2efe07c702"
                  },
                  "revision": 1,
                  "sourceSha256": "b0fca1c7deaf5489242a85f6473abd15a3150ccb3ad90708416f13363d9400a6",
                  "worksheetId": "ms-g9-afr-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "908c1f5a2ce5426d88fc03a67e6d4e29",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t3-b-e-ms-20261115-afr-01-r1",
                  "nativeExportSha256": "74aef2b5f0f0ecf9beee7b7ce17c0e8dd26df186421de2e3573f979975076e75",
                  "pdfSha256": "920fdc2dc86f40d9a9465dee66cafd96fc3ee89bce984381b6c07b0aef876837",
                  "ramzi": {
                    "canonicalSourceSha256": "e01f4882b83e622531c0dfd24d0cfde5186235c477575ef50836620203e29957",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "aac7c117cbf7b8cdc0118e5cd7564d070cacc6d27f6975a94146723dfd23c03f",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-afr-01-r1.json",
                    "manifestSha256": "a4005a92d2f1579c2ef3832e658aee4bd5286270644f26b23847172057f9c4d0",
                    "nativeExportSha256": "74aef2b5f0f0ecf9beee7b7ce17c0e8dd26df186421de2e3573f979975076e75",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "74aef2b5f0f0ecf9beee7b7ce17c0e8dd26df186421de2e3573f979975076e75",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "d9701384069eb511d8045f42246304870b1149fbbdc5a28d6b5d4c2efe07c702"
                  },
                  "revision": 1,
                  "sourceSha256": "e01f4882b83e622531c0dfd24d0cfde5186235c477575ef50836620203e29957",
                  "worksheetId": "ms-g9-afr-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "df74b8a1382c4bc3952f3c8a3d6bfa43",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t3-c-e-ms-20261115-afr-01-r1",
                  "nativeExportSha256": "30d2f0cb7d8a79defc95cc5982405f77555da1fcec39a2c75076bfb7431ce63c",
                  "pdfSha256": "13c77ff370852e3168efa678a58a3a2d67a318901bdd8880a8cd3d220507abc3",
                  "ramzi": {
                    "canonicalSourceSha256": "6e75814493af62d5476f1166a03877b6888cb15817f7d2f7ac87e208e446f2ce",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "aac7c117cbf7b8cdc0118e5cd7564d070cacc6d27f6975a94146723dfd23c03f",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-afr-01-r1.json",
                    "manifestSha256": "3b19fc35984e0fdb33ae19ad0c3430572e364b5ca54dd925a365d8e9875e380d",
                    "nativeExportSha256": "30d2f0cb7d8a79defc95cc5982405f77555da1fcec39a2c75076bfb7431ce63c",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "30d2f0cb7d8a79defc95cc5982405f77555da1fcec39a2c75076bfb7431ce63c",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "d9701384069eb511d8045f42246304870b1149fbbdc5a28d6b5d4c2efe07c702"
                  },
                  "revision": 1,
                  "sourceSha256": "6e75814493af62d5476f1166a03877b6888cb15817f7d2f7ac87e208e446f2ce",
                  "worksheetId": "ms-g9-afr-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T72",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "7ed50f3d7f8145acad25939beaabc293",
                  "pb": "908c1f5a2ce5426d88fc03a67e6d4e29",
                  "pc": "df74b8a1382c4bc3952f3c8a3d6bfa43"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 4,
          "title": "משולש שווה־שוקיים",
          "description": "ישרים מקבילים וזוויות, תכונות משולש שווה-שוקיים, זוויות בסיס, חוצה זווית ושאלות הוכחה. הקדמה לדלתון.",
          "group": "geo",
          "icon": "tritick",
          "noamTopicId": "G9-T15",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T15",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-iso-01-r1",
              "label": "משפטים הפוכים במשולש שווה־שוקיים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "bf547a4101f24b4e883f89e376e4298d",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t4-a-e-ms-20261117-iso-01-r1",
                  "nativeExportSha256": "5b29e5bc2f41570ab3eaebaa22eb937ed72442e0e7e2e56b75b7bfb83cd012c2",
                  "pdfSha256": "a739232cbb50f41bfe8be72efeda53d10494b8d1fae6dfbc72f898db6bf4427d",
                  "revision": 1,
                  "sourceSha256": "a44c53faaccbf5fee010a0949dd804a02e2b19d128dfdacb942995ebcbb5387d",
                  "worksheetId": "ms-g9-iso-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "5e0757ec18454cc8b2ba09b393a0cef0",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t4-b-e-ms-20261117-iso-01-r1",
                  "nativeExportSha256": "7d734e6ef841abfa9478a32585cc00d6dc456550693f60e5e4cf44f3318a0719",
                  "pdfSha256": "1676571a4cc104809592e7fbcf983b48de8bfb3289e25e73826e2159cb16f5ba",
                  "revision": 1,
                  "sourceSha256": "aebf40bc83352bd0f8133e5e7b41bf8a846dcabe87ce4c7ee7a5ad929ee2c6b9",
                  "worksheetId": "ms-g9-iso-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c7e32410da0c44b2a27f93442cff1028",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t4-c-e-ms-20261117-iso-01-r1",
                  "nativeExportSha256": "1dfe0c47ac9c45d799a286058665367616f2d34b9d4985ef76ee27ec9288e1bf",
                  "pdfSha256": "a960be5568c8b01a83decab0d5614bc9b6e719a65791e6f8fa3437df1eb81bc7",
                  "revision": 1,
                  "sourceSha256": "3946b85cfbe3957dd6c4dad3cfb869048aaad7facd87dc34338cd5ba12987edf",
                  "worksheetId": "ms-g9-iso-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T97",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "bf547a4101f24b4e883f89e376e4298d",
                  "pb": "5e0757ec18454cc8b2ba09b393a0cef0",
                  "pc": "c7e32410da0c44b2a27f93442cff1028"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 5,
          "title": "הפונקציה הריבועית",
          "description": "הצגות הפרבולה, קודקוד וציר סימטריה, נקודות אפס, הזזות, תחומים, פרמטרים וחיתוך בין גרפים.",
          "group": "fun",
          "icon": "parabola",
          "noamTopicId": "G9-T06",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T06",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-qvl-01-r1",
              "label": "ט׳ מצומצמת · פונקציה ריבועית: הצבה ופתרון משוואה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "58827e72995b40858899d498dfdcad43",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t5-a-e-ms-20261117-qvl-01-r1",
                  "nativeExportSha256": "4d3baa925def07a584c91e1d2bda8204ab6050799966a8bf1ce753603c61741d",
                  "pdfSha256": "9e4153e70fa1897e47d9977e64f0a604119d86aea961f67edb9ab7039aa6b5a1",
                  "revision": 1,
                  "sourceSha256": "e4fbe980630b2d86aef6318d4c2899596bcbf332ceac32e1218e3302bbae2eaf",
                  "worksheetId": "ms-g9-qvl-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "b50ec3a847e3450b8334c972182e0204",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t5-b-e-ms-20261117-qvl-01-r1",
                  "nativeExportSha256": "11961e111b4403c292e449ce614002fd0c5d80f86bbafc5fa7cb837f00cb806e",
                  "pdfSha256": "ac9cdd0801e8b9aa310aeb9cd18b7c06ff8a4a153c5db072c13010f12a750784",
                  "revision": 1,
                  "sourceSha256": "71e543f0b22258b597e94a232ff9142fcc92f7c4e78bb55830e2532e4e853d3f",
                  "worksheetId": "ms-g9-qvl-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3edfc4d4b1b84f5fbe8e5d9fbd9171c0",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t5-c-e-ms-20261117-qvl-01-r1",
                  "nativeExportSha256": "456a8018c5f65320ebf567a4a72c6ca7c9703505cd474f979b3af43ec9d4a6eb",
                  "pdfSha256": "f45edfb3c2a8aa0f5c1aa02cb00400e1653462ed6e0c6507c23b86186977bb31",
                  "revision": 1,
                  "sourceSha256": "2a99532c6390c27fafcdbf6c738aa8dd7ecebbeae14d39ff34d23b79b044334c",
                  "worksheetId": "ms-g9-qvl-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T50",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "58827e72995b40858899d498dfdcad43",
                  "pb": "b50ec3a847e3450b8334c972182e0204",
                  "pc": "3edfc4d4b1b84f5fbe8e5d9fbd9171c0"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-qsh-01-r1",
              "label": "הזזות של פרבולה והצגת קודקוד · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "55df00341e49450a92b59df82afb7f92",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t5-a-e-ms-20261118-qsh-01-r1",
                  "nativeExportSha256": "5a7aa8622d2c6b9aff40c1bdf2cd4de93c0c1b74a2a16fb3137ee8e647992ec9",
                  "pdfSha256": "a7bb5376c080a8e552b7173c8ec91d25c152bb5d47ef71e9ff5942992b7e666a",
                  "revision": 1,
                  "sourceSha256": "ddadbcf4fffd6a50ac152bc7d7278762674ddc51068923cd41f9b21a52ca2c59",
                  "worksheetId": "ms-g9-qsh-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "8ef4c5a8c6504029986cd3f09e0dd359",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t5-b-e-ms-20261118-qsh-01-r1",
                  "nativeExportSha256": "b8441f052fb5f3aa82359acd0ec7f0376510c9a6d272d5ca00363c3ed95663ee",
                  "pdfSha256": "ca8aa7aac44ebbdd55f78e9ad4112e4b044bd367a16bcddfe9dbf0825935e7dc",
                  "revision": 1,
                  "sourceSha256": "c6da5521bab43937fc5c967e5be1346d55b1018f0f12ae5815abec8c44bc4ea5",
                  "worksheetId": "ms-g9-qsh-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "a8d7f83cbbe0409c91c9f049183d07b4",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t5-c-e-ms-20261118-qsh-01-r1",
                  "nativeExportSha256": "6eef56096660b58e56525a70edfb290f20582a8551c84934d032c56a6c94213e",
                  "pdfSha256": "735a863c806f9365c5594541c488dcd5f30b8c95e8b50e4adb9cd26653088785",
                  "revision": 1,
                  "sourceSha256": "4476bb3c4f1569e54479bff198b4f728bb04f987f3f2c2886b91705da01482fc",
                  "worksheetId": "ms-g9-qsh-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T101",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "55df00341e49450a92b59df82afb7f92",
                  "pb": "8ef4c5a8c6504029986cd3f09e0dd359",
                  "pc": "a8d7f83cbbe0409c91c9f049183d07b4"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 6,
          "title": "משוואות ריבועיות ונוסחת השורשים",
          "description": "פתרון משוואות ריבועיות בעזרת נוסחת השורשים ובפירוק לגורמים, דיסקרימיננטה ומספר הפתרונות ובעיות יישום.",
          "group": "alg",
          "icon": "root",
          "noamTopicId": "G9-T31",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T31",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-qap-01-r1",
              "label": "משוואות ריבועיות — טכניקה אלגברית ונקודות חיתוך של פרבולה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "36b97eae7e154b91b8731fb723f0d4db",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t6-a-e-ms-20261117-qap-01-r1",
                  "nativeExportSha256": "638b9ed90770947c4232b5fe9bee3a61826244ac44482564a960a2ce56748a42",
                  "pdfSha256": "524110151470dc2fca496901a4cce3ac5275ea9af948ae7fda323a06b841fdab",
                  "revision": 1,
                  "sourceSha256": "141da8581db1b841dd52c1a2c2b1f9351d544c016860771bb2fef2ca16713118",
                  "worksheetId": "ms-g9-qap-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "5c29cd897daa488fa2b12f1eb24da62a",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t6-b-e-ms-20261117-qap-01-r1",
                  "nativeExportSha256": "fd4dfb624a53e27463977b62d40f8d204145d141980ffb52421e6742ecd30d3f",
                  "pdfSha256": "dfe4c7d1c622b87372200cf96efb86f0d8744043cc66d98c327b4d5f550e0048",
                  "revision": 1,
                  "sourceSha256": "bfdccafaa5e46ce4dd9afb858c048c8cf745a5ab599d14103cabfe9f6bd89a4e",
                  "worksheetId": "ms-g9-qap-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "715ce5ea427f494a8c32811a2bb6396f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t6-c-e-ms-20261117-qap-01-r1",
                  "nativeExportSha256": "25ec91afcd50e15d2f9ea8e3109ab551d7b55ae6ac7a1a945965d83c5cab8d07",
                  "pdfSha256": "9c58af4f7c1682f95bbf417d0db6fa13ed49d0bc4ef9aa362f0158dc58c1b4d1",
                  "revision": 1,
                  "sourceSha256": "59e2581964530726db20903e99a8c58aab82fbc2012e2c4f3e836868e28719db",
                  "worksheetId": "ms-g9-qap-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T48",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "36b97eae7e154b91b8731fb723f0d4db",
                  "pb": "5c29cd897daa488fa2b12f1eb24da62a",
                  "pc": "715ce5ea427f494a8c32811a2bb6396f"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-qfm-01-r1",
              "label": "ט׳ מצומצמת · נוסחת השורשים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "e0202eeef7fc4a8ca70f389ad7600526",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t6-a-e-ms-20261117-qfm-01-r1",
                  "nativeExportSha256": "8918fd9d06d03efab6bd0030a8e4cffe47d6334c7960a562be19c0d46b9f7a6f",
                  "pdfSha256": "acfbad95c50907726daa372b0136ec02b4b4670714ba07e3aed777ad10778f6b",
                  "revision": 1,
                  "sourceSha256": "6eac688097b5ef2b23022db6bf105c44eced7af36df0e18fd7165f451021a4c4",
                  "worksheetId": "ms-g9-qfm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a26c512b7d3e4fbd8106fdcadbb34b67",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t6-b-e-ms-20261117-qfm-01-r1",
                  "nativeExportSha256": "8214d3e15af14a9c41b46d8df9e3eff7459db09c796f9c3325d258af960280dd",
                  "pdfSha256": "04b06beecbc0a65f7f2e7cd3b0b68a50ff7eba907d30778cdf81fbf73cbc578b",
                  "revision": 1,
                  "sourceSha256": "d288d396937a0a94a10dc4976065df5ec60696eddd67b436823782b455cab2d3",
                  "worksheetId": "ms-g9-qfm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "0a4a1329a3854deca1ea69bc83e825fc",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t6-c-e-ms-20261117-qfm-01-r1",
                  "nativeExportSha256": "77cbfdad73601df6dbc34fc1da5f5cc6d3c65dada721b1a46e8a5d0e73819e3e",
                  "pdfSha256": "c6a50f61463487b0ba00fc5d4bf8f1fe67a7a8b83fac7017c82af7300d9b8660",
                  "revision": 1,
                  "sourceSha256": "cd81e280e57582ca31d8ace7b4eacd4951fa3a1a899f4f198f78c35a9d09d2b5",
                  "worksheetId": "ms-g9-qfm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T100",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "e0202eeef7fc4a8ca70f389ad7600526",
                  "pb": "a26c512b7d3e4fbd8106fdcadbb34b67",
                  "pc": "0a4a1329a3854deca1ea69bc83e825fc"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-qfr-01-r1",
              "label": "נוסחת השורשים לט׳ רגילה: פתרון משוואות ריבועיות ומספר הפתרונות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "696c707d9e4f42049ead576bc0563f6e",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t6-a-e-ms-20261118-qfr-01-r1",
                  "nativeExportSha256": "16fb553809cf5ef88e5e6f20d4788610ef788552bd9e7132c2e6d1376c3c01c1",
                  "pdfSha256": "577f43706bedd87be1e07445538bc4dcd40401bb6a3d65a4ce0685661b897a5b",
                  "revision": 1,
                  "sourceSha256": "0c8e5f8ebef0da26640579ce70189df360a27520b8d29bca2b57cb3b9edb5e0b",
                  "worksheetId": "ms-g9-qfr-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "bc52e89c74dc4cbfaddd2e90c293a8d7",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t6-b-e-ms-20261118-qfr-01-r1",
                  "nativeExportSha256": "97715f6248c0cd55fb110ebc22b0227a714d63c758de1a7d89b99d94228389e1",
                  "pdfSha256": "f585c2084f2e155e83db67768909ceb42f6c97a61c41e7ba7e99def1376d36b2",
                  "revision": 1,
                  "sourceSha256": "bccdd4c3f079b38ad76db5269172b7efa5d5095254882c11b1a4726f958c5627",
                  "worksheetId": "ms-g9-qfr-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "1f19c56dde9748f588a47aca92615f60",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t6-c-e-ms-20261118-qfr-01-r1",
                  "nativeExportSha256": "094284c6883ecc2595ad6a0f576dc4a960dbec4bd57d22a9b0e785d3595a4450",
                  "pdfSha256": "4d8e0213d425c2f74b97b2a5ae09a8e871b0353effdaf4e3ba5917dc34033a37",
                  "revision": 1,
                  "sourceSha256": "e3236c158d383d9032c88e4f5caa13893e5461b80eb8dbb09a765f52dc1f3e3f",
                  "worksheetId": "ms-g9-qfr-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T102",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "696c707d9e4f42049ead576bc0563f6e",
                  "pb": "bc52e89c74dc4cbfaddd2e90c293a8d7",
                  "pc": "1f19c56dde9748f588a47aca92615f60"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 47,
          "title": "משוואות רציונליות",
          "description": "תחום הצבה, פירוק מכנים לגורמים וקבילות פתרונות. קובצי PDF בשלוש רמות.",
          "group": "alg",
          "icon": "frac",
          "publicationMode": "pdf-only",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "04786c9d5ed04b30a67480e192b4706f",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "54ed203698a141cda131ccf08f274a2c",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "1bbc10333cf74e6fa251ed34575e6320",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          },
          "reviewedBaseBinding": {
            "editionId": "ms-20261115-rat-01-r1",
            "label": "משוואות רציונליות",
            "levels": [
              {
                "key": "a",
                "label": "רמה א׳",
                "pdfId": "04786c9d5ed04b30a67480e192b4706f",
                "labelSource": "default",
                "viewerLevel": "A",
                "learningId": "g9-t47-a-e-ms-20261115-rat-01-r1",
                "nativeExportSha256": "0708e5dfde21c2d43d898d08316d01406f502a0153872c0f7370120e34b3980e",
                "pdfSha256": "22c5f23a7d488553c565abcca3bbd45f6946341c574b242ee7c34d016f2aad17",
                "ramzi": {
                  "canonicalSourceSha256": "ee351ed9d96aeb0c2becf84759bee02d99f72e7f49c9e267559de26ab061cc9a",
                  "hintCount": 54,
                  "itemCount": 18,
                  "learningScopeSha256": "778d356c0f54b334f711a9c9f813fc598fe4c1ce18a7d7c9191a7d807f37175a",
                  "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-rat-01-r1.json",
                  "manifestSha256": "9fb76d6256d403af55a29d5a1018cd5c642202ada963ffd14f48b730a0ea8cea",
                  "nativeExportSha256": "0708e5dfde21c2d43d898d08316d01406f502a0153872c0f7370120e34b3980e",
                  "payloadSha256": "602b3065c5b4c756a415bdb9b7ef200856cdb791a902961188dcb3dd508016fe",
                  "sourceNativeExportSha256": "0708e5dfde21c2d43d898d08316d01406f502a0153872c0f7370120e34b3980e",
                  "status": "ready",
                  "verifiedDbReadbackReceiptSha256": "114f75357421ef26bded825ba8cf89993ed9fba2cdc143732d93b171118b618d"
                },
                "revision": 1,
                "sourceSha256": "ee351ed9d96aeb0c2becf84759bee02d99f72e7f49c9e267559de26ab061cc9a",
                "worksheetId": "ms-g9-rat-01-a-r1"
              },
              {
                "key": "b",
                "label": "רמה ב׳",
                "pdfId": "54ed203698a141cda131ccf08f274a2c",
                "labelSource": "default",
                "viewerLevel": "B",
                "learningId": "g9-t47-b-e-ms-20261115-rat-01-r1",
                "nativeExportSha256": "c1e014273dbdd57e72effb789ba7a28daad7603137787313c527b32b47b5f871",
                "pdfSha256": "0a138b72719a224de906c8cf39efa55c5e8c65eb7f6af035f1d41a42262cb4c0",
                "ramzi": {
                  "canonicalSourceSha256": "4cb35c4be42cb9a2832da689e2e50ee1e8641ab02ec692a3a9d2f22d3601935e",
                  "hintCount": 54,
                  "itemCount": 18,
                  "learningScopeSha256": "778d356c0f54b334f711a9c9f813fc598fe4c1ce18a7d7c9191a7d807f37175a",
                  "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-rat-01-r1.json",
                  "manifestSha256": "59e20047a7dcf2d4e26370188f7c3590e5dd1b126ee610968a6b61e932661437",
                  "nativeExportSha256": "c1e014273dbdd57e72effb789ba7a28daad7603137787313c527b32b47b5f871",
                  "payloadSha256": "602b3065c5b4c756a415bdb9b7ef200856cdb791a902961188dcb3dd508016fe",
                  "sourceNativeExportSha256": "c1e014273dbdd57e72effb789ba7a28daad7603137787313c527b32b47b5f871",
                  "status": "ready",
                  "verifiedDbReadbackReceiptSha256": "114f75357421ef26bded825ba8cf89993ed9fba2cdc143732d93b171118b618d"
                },
                "revision": 1,
                "sourceSha256": "4cb35c4be42cb9a2832da689e2e50ee1e8641ab02ec692a3a9d2f22d3601935e",
                "worksheetId": "ms-g9-rat-01-b-r1"
              },
              {
                "key": "c",
                "label": "רמת מצוינות",
                "pdfId": "1bbc10333cf74e6fa251ed34575e6320",
                "labelSource": "default",
                "viewerLevel": "E",
                "learningId": "g9-t47-c-e-ms-20261115-rat-01-r1",
                "nativeExportSha256": "1e6e7314c5d9819b65ae791cd203511e2b4424cefdca8880a962e71d40656e64",
                "pdfSha256": "44a418b5429f9d7a462c8b38ae9abdf80b6c160efeb8c93e16b08f8ed0c47135",
                "ramzi": {
                  "canonicalSourceSha256": "af097a70b9b8b279c62bac7e0ac7f409d12c385f839ae5d7ca9347c21baa1788",
                  "hintCount": 54,
                  "itemCount": 18,
                  "learningScopeSha256": "778d356c0f54b334f711a9c9f813fc598fe4c1ce18a7d7c9191a7d807f37175a",
                  "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261115-rat-01-r1.json",
                  "manifestSha256": "cae4d5d89b221684bf9d10d9c750a9a8cba5490354252b9bb9b3bfef7e4dcf6c",
                  "nativeExportSha256": "1e6e7314c5d9819b65ae791cd203511e2b4424cefdca8880a962e71d40656e64",
                  "payloadSha256": "602b3065c5b4c756a415bdb9b7ef200856cdb791a902961188dcb3dd508016fe",
                  "sourceNativeExportSha256": "1e6e7314c5d9819b65ae791cd203511e2b4424cefdca8880a962e71d40656e64",
                  "status": "ready",
                  "verifiedDbReadbackReceiptSha256": "114f75357421ef26bded825ba8cf89993ed9fba2cdc143732d93b171118b618d"
                },
                "revision": 1,
                "sourceSha256": "af097a70b9b8b279c62bac7e0ac7f409d12c385f839ae5d7ca9347c21baa1788",
                "worksheetId": "ms-g9-rat-01-c-r1"
              }
            ],
            "publicationMode": "pdf-only",
            "routing": {
              "resolvedNoamPrefix": "G9-T93",
              "aiHintShown": true,
              "usesViewer": true,
              "viewerPath": "worksheet-viewer-noam.html",
              "siblingPdfQuery": {
                "pa": "04786c9d5ed04b30a67480e192b4706f",
                "pb": "54ed203698a141cda131ccf08f274a2c",
                "pc": "1bbc10333cf74e6fa251ed34575e6320"
              }
            },
            "status": "published"
          }
        },
        {
          "id": 46,
          "title": "דלתון",
          "description": "זיהוי דלתון, שני זוגות של צלעות סמוכות שוות, קודקודי ראש וצד, אלכסון ראשי ומשני, שטח, היקף והוכחות.",
          "group": "geo",
          "icon": "star",
          "noamTopicId": "G9-T46",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T46",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-kte-01-r1",
              "label": "דלתון — זוויות, האלכסון הראשי ושטח · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "e6d9fd16fec044bd98993bd67673cd08",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t46-a-e-ms-20261117-kte-01-r1",
                  "nativeExportSha256": "a4140b30dadeb3c391392c0fcd63196b1536a7c6cae52c2db9955a2c9faa56a6",
                  "pdfSha256": "afd952fc2baaebb2ec2ec8b06b477be190aa2abe6c80e71360a59f477e71c1b9",
                  "revision": 1,
                  "sourceSha256": "2b82ae96f6938f17ecafba8d8caa3704a23634267a8a9071db16e83d26655eec",
                  "worksheetId": "ms-g9-kte-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "9fe7e16d054b47b3996916115fc1fedd",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t46-b-e-ms-20261117-kte-01-r1",
                  "nativeExportSha256": "4fa0eac5f535f4ce6bc73021b71634f206c8a5548162d490fd9d2aa0799310ae",
                  "pdfSha256": "088d3eefdbd3db17d070ff7da6bec94d5470fbf34680ce242d336554563cff74",
                  "revision": 1,
                  "sourceSha256": "6ace1db0f55b2e679a922cd7841b913958cad45bb30f5d73919929b00e2ac656",
                  "worksheetId": "ms-g9-kte-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "ab74337f273443acac12e0b1597d6d30",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t46-c-e-ms-20261117-kte-01-r1",
                  "nativeExportSha256": "c2bc93060d513054ec480149c0b854c5fcd544b97aa6795d5d69af5523027b6c",
                  "pdfSha256": "52af5b7744cb6393dd5dccf50e6a888c7e000e61a8377effe50fc36b7253930d",
                  "revision": 1,
                  "sourceSha256": "e3461c8c5536c1c4dd96ea84e79e62d049b9421ea0fd690e407815c94ff2ec4f",
                  "worksheetId": "ms-g9-kte-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T96",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "e6d9fd16fec044bd98993bd67673cd08",
                  "pb": "9fe7e16d054b47b3996916115fc1fedd",
                  "pc": "ab74337f273443acac12e0b1597d6d30"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 7,
          "title": "המקבילית",
          "description": "זיהוי מקבילית, תכונות הצלעות, הזוויות והאלכסונים, שטח, היקף ושאלות הוכחה.",
          "group": "geo",
          "icon": "pgram",
          "noamTopicId": "G9-T17",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T17",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261113-par-r1",
              "label": "מקבילית — תכונות ותנאי זיהוי · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "a6a84c2e19124d8eb16e0c4dc8eb01d4",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t7-a-e-ms-20261113-par-r1",
                  "nativeExportSha256": "e59c88ead7045b5a57dcaacab460e04a561eae714c3441a1d6d1a26a0fa8d6b9",
                  "pdfSha256": "29ab6a72af7ecf32a4eff9be60d02c290ff5a8ad2df694dcbc7249ad4dc9b7de",
                  "ramzi": {
                    "canonicalSourceSha256": "44fc60256987ef804563f84cd7032d69cd9a904702b3069555f3e6a9a8f55afb",
                    "hintCount": 138,
                    "itemCount": 46,
                    "manifestSha256": "48d05ef6d2fec377525e20ad96edb546c1bdbe1340b9dcf0c7004e4746282280",
                    "nativeExportSha256": "257aa507083772550d4802d7979fac7497cdb2b138ac0aaa0858b85f0ff7aa0d",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "e59c88ead7045b5a57dcaacab460e04a561eae714c3441a1d6d1a26a0fa8d6b9",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "fb338a0227435f45f4423a4bbb8c02551e48bd59a9a9cee17c7cef92dbfbaeaa",
                  "worksheetId": "ms-g9-par-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "2560b554a1184197be749aef6655bb1e",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t7-b-e-ms-20261113-par-r1",
                  "nativeExportSha256": "15b95940e48e48388f82b663f16378a74f6328b5e415ca2089f16ba7b89d0ed2",
                  "pdfSha256": "f9ffb366b5379c432f23b5ffa9d7fce2e680123fdae09d8a96d693cbf6ecf2ac",
                  "ramzi": {
                    "canonicalSourceSha256": "2e5a59f271949168070162bc1aa4aa29ac195e2fc5031e027efeacc1199209c9",
                    "hintCount": 132,
                    "itemCount": 44,
                    "manifestSha256": "80a9a61070f8d184202d2f82459667296f49adb3b0a7ab482893e791c3c6e1ce",
                    "nativeExportSha256": "ffb911d66a2ac3fba7c83b0efc20131d0e3d6da84a8aff52b3471d88e0111df0",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "15b95940e48e48388f82b663f16378a74f6328b5e415ca2089f16ba7b89d0ed2",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "474709649580f511bf652cc9c4644e8a75252f34dd9e1a399900b4880232f6ea",
                  "worksheetId": "ms-g9-par-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "fa4d110e7808468491c54abb6af38be2",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t7-c-e-ms-20261113-par-r1",
                  "nativeExportSha256": "523150bc775cac5bb58487c94fa5c1e83416f7c87a2d09e99f4d1513f9148a62",
                  "pdfSha256": "697075480ed7ea106610ba624f584ad53f0803a1e7f9272e1c22455322f2a94b",
                  "ramzi": {
                    "canonicalSourceSha256": "c08966a26378c3b8351ad95ec49ab8a048f85ac5dcddb4fb3d4683d36b888926",
                    "hintCount": 138,
                    "itemCount": 46,
                    "manifestSha256": "4ec21b8c0f9e011b60c3ac68aca665a1a46b9eecde69bab65a0a67b34e1343f9",
                    "nativeExportSha256": "523150bc775cac5bb58487c94fa5c1e83416f7c87a2d09e99f4d1513f9148a62",
                    "payloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
                    "sourceNativeExportSha256": "523150bc775cac5bb58487c94fa5c1e83416f7c87a2d09e99f4d1513f9148a62",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6"
                  },
                  "revision": 1,
                  "sourceSha256": "751da636ed85cdad991b5a886924f72a6c4a3deaf30a425f336369ddb03a896c",
                  "worksheetId": "ms-g9-par-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T85",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "a6a84c2e19124d8eb16e0c4dc8eb01d4",
                  "pb": "2560b554a1184197be749aef6655bb1e",
                  "pc": "fa4d110e7808468491c54abb6af38be2"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261113-par-02-r1",
              "label": "מקבילית — הוכחות וסימטריה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b1e2fc9246c24ab5a2893fb47edab594",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t7-a-e-ms-20261113-par-02-r1",
                  "nativeExportSha256": "806c6d00148f7f5b3784192213ef9d4ac47873e26c2a2ddf7e32cb92358f3f7b",
                  "pdfSha256": "ee2eba0f636c4bf76ea49ddc743d80d86bff4e88593bccf175479bc690299370",
                  "ramzi": {
                    "canonicalSourceSha256": "a22f4eea2a0aedf1c2e1fff7037a77c114cfbae101c952e5120a78084c1377d8",
                    "hintCount": 195,
                    "itemCount": 65,
                    "learningScopeSha256": "be85bf763702ce0dc03527686d3e190f9e285458deb3a2b92839e6a2072017c6",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261113-par-02-r1.json",
                    "manifestSha256": "3a7b93717e2f5130d88493f6f74ec07657175c6e86ea34f685044956ab4fcf05",
                    "nativeExportSha256": "f7a69ccb8449fe057647acf8ae9890ba897477eac591baf665f4c3a32ea9e4b1",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "806c6d00148f7f5b3784192213ef9d4ac47873e26c2a2ddf7e32cb92358f3f7b",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "3e27d1d37dad2a45ef16376ae3eea51bee14e9bc253df5a63d34a42a28b1ab01"
                  },
                  "revision": 1,
                  "sourceSha256": "a22f4eea2a0aedf1c2e1fff7037a77c114cfbae101c952e5120a78084c1377d8",
                  "worksheetId": "ms-g9-par-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "23fff0c52ad54c9abebd49c036a5cb16",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t7-b-e-ms-20261113-par-02-r1",
                  "nativeExportSha256": "a1c0b46b742329433096412ec4a04014a6c515a38535d8599c9b6ad9b6619df0",
                  "pdfSha256": "ad1b760479890bc85c1ca20ac55f552dfbc662adca89459dd6d7aad3c1005b0d",
                  "ramzi": {
                    "canonicalSourceSha256": "2fe7dc825040fdc65d26aa3bfc189a966363bccde0ba58f7752888cb176947c0",
                    "hintCount": 165,
                    "itemCount": 55,
                    "learningScopeSha256": "be85bf763702ce0dc03527686d3e190f9e285458deb3a2b92839e6a2072017c6",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261113-par-02-r1.json",
                    "manifestSha256": "01e0e7f5968a4c0186c32a787892a43ac65d24637b5edb5add09c3e9285c6302",
                    "nativeExportSha256": "b79a64c03118035e7cbdb0c27c5034fda8a440de688a5d1c0bc04da69fab2be0",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "a1c0b46b742329433096412ec4a04014a6c515a38535d8599c9b6ad9b6619df0",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "3e27d1d37dad2a45ef16376ae3eea51bee14e9bc253df5a63d34a42a28b1ab01"
                  },
                  "revision": 1,
                  "sourceSha256": "2fe7dc825040fdc65d26aa3bfc189a966363bccde0ba58f7752888cb176947c0",
                  "worksheetId": "ms-g9-par-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "75d689c5b5a349e694c2e4f63978daac",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t7-c-e-ms-20261113-par-02-r1",
                  "nativeExportSha256": "45bfe6066d20b5f18b1418c9cd8307abe70a173eab4fe86de19c931c919ddf15",
                  "pdfSha256": "6cb5228e0958fc593b5f77a77e85641726766a2841f06617bb4ab283215ea3ae",
                  "ramzi": {
                    "canonicalSourceSha256": "65587993fb137388128ad166620ceda78e791935572bf058ba6b11252d824cec",
                    "hintCount": 162,
                    "itemCount": 54,
                    "learningScopeSha256": "be85bf763702ce0dc03527686d3e190f9e285458deb3a2b92839e6a2072017c6",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261113-par-02-r1.json",
                    "manifestSha256": "60860b6afb3f351e2f6112c97f4cffd173fb7ca792fa58339af3fd8b73bd228d",
                    "nativeExportSha256": "cbe32fc7110295013ca4f3b3f52b356db29eb50b093547450823ede40184735e",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "45bfe6066d20b5f18b1418c9cd8307abe70a173eab4fe86de19c931c919ddf15",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "3e27d1d37dad2a45ef16376ae3eea51bee14e9bc253df5a63d34a42a28b1ab01"
                  },
                  "revision": 1,
                  "sourceSha256": "65587993fb137388128ad166620ceda78e791935572bf058ba6b11252d824cec",
                  "worksheetId": "ms-g9-par-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T88",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b1e2fc9246c24ab5a2893fb47edab594",
                  "pb": "23fff0c52ad54c9abebd49c036a5cb16",
                  "pc": "75d689c5b5a349e694c2e4f63978daac"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261113-par-03-r1",
              "label": "מקבילית — משפטים הפוכים וזיהוי · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "26c3fb6b6b834a4b83a00a1f3efcbba5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t7-a-e-ms-20261113-par-03-r1",
                  "nativeExportSha256": "5be27974f8b9bbb7d2d0a95c314376ce72f7d9196d529c7b24e53d6078644b79",
                  "pdfSha256": "c05ad358b83cc4ac6b1b67e6a0a38ae91c6a5e56e879e2cc7de0fe1e605e91af",
                  "ramzi": {
                    "canonicalSourceSha256": "c4bba6db8c1ec0fbd8e448a9dec0bffd78581ee01173bd38b4ff63e48269c9fb",
                    "hintCount": 114,
                    "itemCount": 38,
                    "learningScopeSha256": "310091051b0cacafcddba0f4f843117fb36439fdd367a8ca1ca2d03449fc3f8b",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261113-par-03-r1.json",
                    "manifestSha256": "daf25f4bd811aa6eafa9f3ec7d4b42ded43b32e7719d031f1901ad75a421e5c6",
                    "nativeExportSha256": "0c49adb75827048e527dcc56d04dbcba593a83cd2899f1428437dcbf917666f9",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "5be27974f8b9bbb7d2d0a95c314376ce72f7d9196d529c7b24e53d6078644b79",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "68f65c671c031d67886afff13b8d2c45642312da27ab6ee41f471d77c45fe229"
                  },
                  "revision": 1,
                  "sourceSha256": "c4bba6db8c1ec0fbd8e448a9dec0bffd78581ee01173bd38b4ff63e48269c9fb",
                  "worksheetId": "ms-g9-par-03-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "4a20f98d630b4c478a0876dd52b9ed40",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t7-b-e-ms-20261113-par-03-r1",
                  "nativeExportSha256": "74255149ce477142196d7a17c38105c4e06c6e9acc552606fa8a50bc47e2d236",
                  "pdfSha256": "a40ef513792a4a9e5a67f62b3f7a0030a9251a77f9d86378ec9e82aa1564299e",
                  "ramzi": {
                    "canonicalSourceSha256": "12d5e994730f32b75c3dd5e97178658662d8ed3cc3110f27f3ecf4d8999d5640",
                    "hintCount": 93,
                    "itemCount": 31,
                    "learningScopeSha256": "310091051b0cacafcddba0f4f843117fb36439fdd367a8ca1ca2d03449fc3f8b",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261113-par-03-r1.json",
                    "manifestSha256": "4483db6145c711c1264b520ba0785a0f8b269206c11f62d9c932172be983f615",
                    "nativeExportSha256": "12eda126b6cc58cfafe31addb83e2205d94a1df23750c4c82df3c741455874a5",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "74255149ce477142196d7a17c38105c4e06c6e9acc552606fa8a50bc47e2d236",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "68f65c671c031d67886afff13b8d2c45642312da27ab6ee41f471d77c45fe229"
                  },
                  "revision": 1,
                  "sourceSha256": "12d5e994730f32b75c3dd5e97178658662d8ed3cc3110f27f3ecf4d8999d5640",
                  "worksheetId": "ms-g9-par-03-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "46f9202e918441928447db3c441f3d3f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t7-c-e-ms-20261113-par-03-r1",
                  "nativeExportSha256": "18d389ff8899ab2a5706d83edd579701badbf94f639f7441be225298c4533b19",
                  "pdfSha256": "7711a4eca4081b861960eab93288c153e7ef66f0b5c745347fde867abb3e62bd",
                  "ramzi": {
                    "canonicalSourceSha256": "17eb201d1c3aa870352b9a88c8e09cced5dabe24bb6ca87bae3303f19ca77c8f",
                    "hintCount": 93,
                    "itemCount": 31,
                    "learningScopeSha256": "310091051b0cacafcddba0f4f843117fb36439fdd367a8ca1ca2d03449fc3f8b",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261113-par-03-r1.json",
                    "manifestSha256": "5877b67634b55196437613ae53b29fe786e446f8027908954d9a1443fa09fbfa",
                    "nativeExportSha256": "7c9880699a5df78938955518ddc211b27b593d21a5e55d8442a9ece529045e97",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "18d389ff8899ab2a5706d83edd579701badbf94f639f7441be225298c4533b19",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "68f65c671c031d67886afff13b8d2c45642312da27ab6ee41f471d77c45fe229"
                  },
                  "revision": 1,
                  "sourceSha256": "17eb201d1c3aa870352b9a88c8e09cced5dabe24bb6ca87bae3303f19ca77c8f",
                  "worksheetId": "ms-g9-par-03-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T89",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "26c3fb6b6b834a4b83a00a1f3efcbba5",
                  "pb": "4a20f98d630b4c478a0876dd52b9ed40",
                  "pc": "46f9202e918441928447db3c441f3d3f"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261113-par-04-r1",
              "label": "טרפז שווה־שוקיים: תוצאות מתכונות המקבילית · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "d1af58a5e73745faba0aba254b4e2c6c",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t7-a-e-ms-20261113-par-04-r1",
                  "nativeExportSha256": "0c766fa48c85fd3300e2bbbfd029567a6c5ff89904a6d55fa3ffe742106c4d6e",
                  "pdfSha256": "ec202fb447f9aeea0ef1b0593e7bb22092280dfa422184e5c7d54209afcd6aaa",
                  "ramzi": {
                    "canonicalSourceSha256": "4417ed0015eb8b6010662e7fde584184c9b66b924d8b046bf764d8af4afaac1e",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "27a084041daad64016806d33aba2bc687a6010bda48c60247d77bbed1d80be47",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261113-par-04-r1.json",
                    "manifestSha256": "9ce9c9fa012e604ff1e11d84bbb3e8aebb6e0310a4d58b0f5eab208093dbd3d1",
                    "nativeExportSha256": "bf4173c66f955848864d9d9e5b58927277cbfe0251d53ac79148eb7c8692fd54",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "0c766fa48c85fd3300e2bbbfd029567a6c5ff89904a6d55fa3ffe742106c4d6e",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "447ae20232d4b7a700a4be4a1aabe217ca41ffb3ed55e667e7258fe6f09a627d"
                  },
                  "revision": 1,
                  "sourceSha256": "4417ed0015eb8b6010662e7fde584184c9b66b924d8b046bf764d8af4afaac1e",
                  "worksheetId": "ms-g9-par-04-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "e957f5b06d514375a1fc32c468a250a1",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t7-b-e-ms-20261113-par-04-r1",
                  "nativeExportSha256": "f94b6288907f3dbf96c078f1a57b6e2654ccc59dee2f2193ec2eef90015e574a",
                  "pdfSha256": "3a19bdd58a942b5766b97bf5e826bde1ef9fcc08ae58bbce51fe5e7bba093a8d",
                  "ramzi": {
                    "canonicalSourceSha256": "cbc4e4385b6335f0e7ad3ab9a86212c04399fe236e070bfaaf506bd3390f9002",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "27a084041daad64016806d33aba2bc687a6010bda48c60247d77bbed1d80be47",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261113-par-04-r1.json",
                    "manifestSha256": "e5eded13049e645cadeb3e1b06b8d14cc9b924b5b669ededd07aad6e636b3682",
                    "nativeExportSha256": "f94b6288907f3dbf96c078f1a57b6e2654ccc59dee2f2193ec2eef90015e574a",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "f94b6288907f3dbf96c078f1a57b6e2654ccc59dee2f2193ec2eef90015e574a",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "447ae20232d4b7a700a4be4a1aabe217ca41ffb3ed55e667e7258fe6f09a627d"
                  },
                  "revision": 1,
                  "sourceSha256": "cbc4e4385b6335f0e7ad3ab9a86212c04399fe236e070bfaaf506bd3390f9002",
                  "worksheetId": "ms-g9-par-04-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "bf58cc24b85643c798c77049ebf619b8",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t7-c-e-ms-20261113-par-04-r1",
                  "nativeExportSha256": "20ab9c26aabd95c9dcc6fe292e6b750035d62cbea0978baabc18297e8a648a6b",
                  "pdfSha256": "eb2e4e9dc34210626e5b4b1bed8ed479e119decb2cda7f5928d979030af33365",
                  "ramzi": {
                    "canonicalSourceSha256": "9357a2562d3a043ff739363475961975b8e57455ed441fb0be70975563f68a13",
                    "hintCount": 72,
                    "itemCount": 24,
                    "learningScopeSha256": "27a084041daad64016806d33aba2bc687a6010bda48c60247d77bbed1d80be47",
                    "learningScopeUrl": "/noam-ai/learning-scopes/ms-20261113-par-04-r1.json",
                    "manifestSha256": "1edb3aeee8c22ea7819e6aa2f18a7c222a2f0705959f6818d3afc08ab4671161",
                    "nativeExportSha256": "20ab9c26aabd95c9dcc6fe292e6b750035d62cbea0978baabc18297e8a648a6b",
                    "payloadSha256": "2d78b143ab4abc10711d040e78e7d9696f8104c6288e8fa791358e3fb42bf768",
                    "sourceNativeExportSha256": "20ab9c26aabd95c9dcc6fe292e6b750035d62cbea0978baabc18297e8a648a6b",
                    "status": "ready",
                    "verifiedDbReadbackReceiptSha256": "447ae20232d4b7a700a4be4a1aabe217ca41ffb3ed55e667e7258fe6f09a627d"
                  },
                  "revision": 1,
                  "sourceSha256": "9357a2562d3a043ff739363475961975b8e57455ed441fb0be70975563f68a13",
                  "worksheetId": "ms-g9-par-04-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T90",
                "aiHintShown": true,
                "usesViewer": true,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "d1af58a5e73745faba0aba254b4e2c6c",
                  "pb": "e957f5b06d514375a1fc32c468a250a1",
                  "pc": "bf58cc24b85643c798c77049ebf619b8"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-par-05-r1",
              "label": "בניית מקבילית בסרגל, במחוגה ובמערכת צירים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3cc25c74bd3649199f23d393ab730e23",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t7-a-e-ms-20261117-par-05-r1",
                  "nativeExportSha256": "51e4a129167dd875fcd24d9ead9e01bd5bf3f01a2b994509b4ccdfaa63d54033",
                  "pdfSha256": "67737c262dceea87ca9a1b017ad0ed8937828cf1d4956d7814abf3d61fad3495",
                  "revision": 1,
                  "sourceSha256": "b6a10ecb724652b49093b759f1854f2d9677c077d4c238d1d60744c4603eb5c7",
                  "worksheetId": "ms-g9-par-05-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "6c55dbbd84a341268eb31531946e8ba9",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t7-b-e-ms-20261117-par-05-r1",
                  "nativeExportSha256": "3c8b669a6f17e55249c76973b0b644ce9ceaae5ac9b1898201050a37815e8377",
                  "pdfSha256": "f03e6f89a562608744b4034b31368592583468e19364fc41fc8fa3b5e73bb1f7",
                  "revision": 1,
                  "sourceSha256": "c90380895e45b47509cfd26a03a824b0cd8f97cbcfcb256dd54e73b35b0b2fa2",
                  "worksheetId": "ms-g9-par-05-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "150e84e1a72945ac84e63db02f75a858",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t7-c-e-ms-20261117-par-05-r1",
                  "nativeExportSha256": "1d4789c4b10e20d147147395b63d73b09397ff59845d32b709dea50490325381",
                  "pdfSha256": "f4bcfa215b7083a32dbaa7f23a6ba9c644e6fa746653c24fb20f393a5e6df07d",
                  "revision": 1,
                  "sourceSha256": "07c46920385ac95a3c50b5448ff68115e91fca3c202af903d5205b17cba90d86",
                  "worksheetId": "ms-g9-par-05-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T66",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3cc25c74bd3649199f23d393ab730e23",
                  "pb": "6c55dbbd84a341268eb31531946e8ba9",
                  "pc": "150e84e1a72945ac84e63db02f75a858"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 8,
          "title": "אי־שוויונות ריבועיים ומערכות משוואות",
          "description": "פתרון אי-שוויונות ריבועיים, מערכות לא-ליניאריות, חיתוך ישר ופרבולה ובעיות יישומיות.",
          "group": "fun",
          "icon": "lt",
          "noamTopicId": "G9-T07",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T07",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-qin-01-r1",
              "label": "אי־שוויון ריבועי — פתרון בעזרת גרף וסקיצה של פרבולה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "dd065333b62f4aa88957c1c2b4fbd2cc",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t8-a-e-ms-20261117-qin-01-r1",
                  "nativeExportSha256": "90643805ab80d4a548171fc37d6d2f77781d002c456b4bd3c4b1b0854756772f",
                  "pdfSha256": "a13659058f8cd979641b9bdbf47daf34e965acf81541a5ab1d8635c51b53db87",
                  "revision": 1,
                  "sourceSha256": "4b8bf85425cb6576401f661a07692add7c90c7821875a4cdf41ceedbe943479c",
                  "worksheetId": "ms-g9-qin-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "14a156148aae41878e3f3c13aeca0893",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t8-b-e-ms-20261117-qin-01-r1",
                  "nativeExportSha256": "1bfc4dee04ff207958c3e851905b33fb66d931436a0cedbe10e25c18350f65df",
                  "pdfSha256": "695b6d85b686385fbd3a6f3e25aca135981137407606c5f4775e60a973b045d5",
                  "revision": 1,
                  "sourceSha256": "15c56191069e6a079fe5e0055886040d0a2234aa5f971f86c6cc303c0b1542a7",
                  "worksheetId": "ms-g9-qin-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3805bd63ad5d4ef0a6989b4c7fa338d5",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t8-c-e-ms-20261117-qin-01-r1",
                  "nativeExportSha256": "0f66e9175ef5d3d8665f44ec4c3e57a342878de4ab6e9ef4440944864e945741",
                  "pdfSha256": "e5b88bfc19200f9c1cc0900e67c2d1c27fd7424498681bb1b4624af1308f336f",
                  "revision": 1,
                  "sourceSha256": "fb0b9e1d513f38db6551aec3c51c019ebb6a0da1ac1d89ab7abc472bc1815961",
                  "worksheetId": "ms-g9-qin-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T49",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "dd065333b62f4aa88957c1c2b4fbd2cc",
                  "pb": "14a156148aae41878e3f3c13aeca0893",
                  "pc": "3805bd63ad5d4ef0a6989b4c7fa338d5"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-syq-01-r1",
              "label": "מערכת של ישר ופרבולה — פתרון אלגברי ונקודות חיתוך · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "5d4484deaaa24c6a98c11f6c7cbe1cc2",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t8-a-e-ms-20261117-syq-01-r1",
                  "nativeExportSha256": "7cb52cbb3cf80ebab03068e1ae69aaf1f6dcf33f201896743624f8ca17d4361a",
                  "pdfSha256": "5ff4fd344f749f474c21bf99072ed57d18804c8ae357e8f77871c19ee64ac9b7",
                  "revision": 1,
                  "sourceSha256": "b367d6635133352e9164b28181001899de1dec9d7624dab76ceae196b6ef637b",
                  "worksheetId": "ms-g9-syq-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "82bca8eff07b4b75ac760ff0e0c17b19",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t8-b-e-ms-20261117-syq-01-r1",
                  "nativeExportSha256": "63cfb8b7ec4ffe3a7321ed75830d3427c721a1799875fc284e4bffc401de3e36",
                  "pdfSha256": "164a24b84627d19582fc802f57e88193a6bd77803c53a0efe4d71135a67e3311",
                  "revision": 1,
                  "sourceSha256": "d38d2e27833c3ee08f0ea8582ba5616411958bbe9bfe006bc5172fe5fa4d221d",
                  "worksheetId": "ms-g9-syq-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "a60abdb5575d471eb794d8507e28b0ed",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t8-c-e-ms-20261117-syq-01-r1",
                  "nativeExportSha256": "07f7bbd97618cd58252eb8426c6548125f8db47934d897283918499af9198c6f",
                  "pdfSha256": "b1915099e66df294845b88d9b939bc0d8ad38c42dc797a18146fc46488275688",
                  "revision": 1,
                  "sourceSha256": "fc410f3cad79747231706e09912b68b58a135d1aadb2555b60a919b0155f63bf",
                  "worksheetId": "ms-g9-syq-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T55",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "5d4484deaaa24c6a98c11f6c7cbe1cc2",
                  "pb": "82bca8eff07b4b75ac760ff0e0c17b19",
                  "pc": "a60abdb5575d471eb794d8507e28b0ed"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 9,
          "title": "סטטיסטיקה",
          "description": "ממוצע, חציון, שכיח וטווח, טבלאות שכיחות, שכיחות יחסית ומצטברת, נתונים מקובצים וגרפים.",
          "group": "stat",
          "icon": "bars",
          "noamTopicId": "G9-T10",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T10",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261118-str-01-r1",
              "label": "ט׳ מצומצמת · ארגון נתונים, שכיחות יחסית, טווח ומדדי מרכז · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "9970baaec3ff46bfbbab9c838cb1db75",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t9-a-e-ms-20261118-str-01-r1",
                  "nativeExportSha256": "c95cd459dc763d1083e3707c8a8636d485deda166cbecb5e876495d104b0897e",
                  "pdfSha256": "5e46097394bb78aa8c1630ae8daacb94e71039915e91932bac9dfc1fb593c687",
                  "revision": 1,
                  "sourceSha256": "5ecb094dd291c9fbfd6113d396dc9bd24b2ca7efeb8b2a99ea8903a319c01815",
                  "worksheetId": "ms-g9-str-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "35568da347874b54921bce0fb67dc8ae",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t9-b-e-ms-20261118-str-01-r1",
                  "nativeExportSha256": "cc7df1c016163d34d2fd46aefc6bf52de57d7ed725d1d867871a699d95fd645c",
                  "pdfSha256": "fb173cfc5a073aa5a0724be36fea83a9b1d3d0121d2ee20396e07f470f6f5baf",
                  "revision": 1,
                  "sourceSha256": "13d5b68fda1fe2195cc4acae84976fc3d816851267f83c1e7d0557b944e3814f",
                  "worksheetId": "ms-g9-str-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "237d094786f04c9a893650132a131053",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t9-c-e-ms-20261118-str-01-r1",
                  "nativeExportSha256": "1b7815d28ff1ad6f6d94a4e6bda5848ef6a8f1ddfc7814cee91931a9de4d8cb5",
                  "pdfSha256": "65a5e064404e6ac9dbb22f14d9872516b1fa67d745a53682eec8f5f444530832",
                  "revision": 1,
                  "sourceSha256": "39f89d7b73715255725045b06abc6dbc41ad6bb062a95754bb9a6b464eb5f020",
                  "worksheetId": "ms-g9-str-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T110",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "9970baaec3ff46bfbbab9c838cb1db75",
                  "pb": "35568da347874b54921bce0fb67dc8ae",
                  "pc": "237d094786f04c9a893650132a131053"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 10,
          "title": "הסתברות",
          "description": "מאורע משלים ואיחוד מאורעות, ניסויים רב-שלביים, עם וללא החזרה, תלות, עצמאות והסתברות מותנית.",
          "group": "stat",
          "icon": "dice",
          "noamTopicId": "G9-T11",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T11",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261116-prc-01-r1",
              "label": "הסתברות בניסוי חד־שלבי: שכיחות יחסית ומאורע משלים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "fc3d4dccf1af451bbb9ad46581480ee6",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t10-a-e-ms-20261116-prc-01-r1",
                  "nativeExportSha256": "0f17c87b9d67d9088885aaad1b298125b35c6ecba2acb3e92a9b5b2aba170760",
                  "pdfSha256": "a0b6c63f37db8d2f47c86ed14ba2b4498ef52a45f1c9fdeb48784054b39338b2",
                  "revision": 1,
                  "sourceSha256": "db1606cdc780a31e9dbed61016d30a4f456a088b0b2f804b24004aeff6819ac6",
                  "worksheetId": "ms-g9-prc-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "86662699e40146c4b8e1f48c1f6dbfc6",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t10-b-e-ms-20261116-prc-01-r1",
                  "nativeExportSha256": "79d0e84c4219d6c565f159091479fbe0761e6d2176ff4bc506e9a0b5036847b2",
                  "pdfSha256": "411cbad93315815e274779239903873ebb3876fd6cd27e548c0558e8691f1604",
                  "revision": 1,
                  "sourceSha256": "2e58ba034e850a9b463c42c7761ef9e4d16848e500a4a7f7fd08ae9381dc0671",
                  "worksheetId": "ms-g9-prc-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3af3ed8d30b54e41ac7fad49c7d090f6",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t10-c-e-ms-20261116-prc-01-r1",
                  "nativeExportSha256": "b95db5b76e4f5f915d7e6f52f90986dc563e4ce262d6e1b6112ef5eec4a7d199",
                  "pdfSha256": "153857a5c4c63ea5de77e26f78d055108b56036bb640ac0d37f9415c30b099a2",
                  "revision": 1,
                  "sourceSha256": "ab9e943011bfffc5da0bfcbe9272d01431219d7069644fa0f105e30a757a23cc",
                  "worksheetId": "ms-g9-prc-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T60",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "fc3d4dccf1af451bbb9ad46581480ee6",
                  "pb": "86662699e40146c4b8e1f48c1f6dbfc6",
                  "pc": "3af3ed8d30b54e41ac7fad49c7d090f6"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261116-prt-01-r1",
              "label": "ניסוי דו־שלבי עם החזרה: שלבים בלתי־תלויים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "f8358246328743b29a01dbe0ad7d45bb",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t10-a-e-ms-20261116-prt-01-r1",
                  "nativeExportSha256": "3a77d9e6b8eff8c38f78b6b95ed9725eda7f216e188acdc315f9f452c1963c5a",
                  "pdfSha256": "ef825ffc16f2cbf24d25ff372996be504af6df277b6507cc70eba67b57552521",
                  "revision": 1,
                  "sourceSha256": "1f3564e36dc431778b199d4f2fa7e50f82eb1f3becbadd3ae84ad02b9bf7ab2b",
                  "worksheetId": "ms-g9-prt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "894406739f3c4a87b8e07acb228fec68",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t10-b-e-ms-20261116-prt-01-r1",
                  "nativeExportSha256": "5f0254dfbaf5e53fca59be1ab81e7b65288efc04c64d5cafa86234528879b2c4",
                  "pdfSha256": "a49b342f92f31065f70acc87e39143ece9a3a5bd932ac5ca42e8751995c408c4",
                  "revision": 1,
                  "sourceSha256": "1176254cc968c9934a64f37880e55988f1912e7fb69ecadddb43fe523803a007",
                  "worksheetId": "ms-g9-prt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "742baf66b75245ef8593c5b50b343cde",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t10-c-e-ms-20261116-prt-01-r1",
                  "nativeExportSha256": "e3fc1ee4dfd909a1569fd8a58b32cc90f8f0a9de7bcce5c6f1f97637a4611517",
                  "pdfSha256": "052983455218329ba53c5d39ec927d3a307796a4a8bb4e63a57cca3638d5d0f7",
                  "revision": 1,
                  "sourceSha256": "21e43552ccbe989f393d2e332b9eb1a80de52b44bc17fd518d4409ed5af35d0b",
                  "worksheetId": "ms-g9-prt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T61",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "f8358246328743b29a01dbe0ad7d45bb",
                  "pb": "894406739f3c4a87b8e07acb228fec68",
                  "pc": "742baf66b75245ef8593c5b50b343cde"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261116-prw-01-r1",
              "label": "ניסוי דו־שלבי בלי החזרה: הסתברויות משתנות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3e1dbd50ab9c40debde8d01b2c93c3cf",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t10-a-e-ms-20261116-prw-01-r1",
                  "nativeExportSha256": "8d9230db8ec31929d6f49ce408eaec104be4e7d548d5d62de2de7af6c307488b",
                  "pdfSha256": "43272f5b49ef2acbef8fa1df646dd2b06e60c33c69c5fa00affc4b360cf6d810",
                  "revision": 1,
                  "sourceSha256": "6520cea54a1487f610ce64187cd65b8e149e13fb4690afcbff22974bab202179",
                  "worksheetId": "ms-g9-prw-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "07c2a60830574f41aa54d49296e89111",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t10-b-e-ms-20261116-prw-01-r1",
                  "nativeExportSha256": "0844ca9a247c1925150775e3ef70e8b85722cf7443521d77a936650d330f3f93",
                  "pdfSha256": "3be00b17a0865d90c95ba11de6083c6273a3260106cf27044373d38c719bb3d6",
                  "revision": 1,
                  "sourceSha256": "71ab9b06377f66eae21eb404e45ce2b0121ec0d85d1eed21292bf703a7279bac",
                  "worksheetId": "ms-g9-prw-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "0daf689cd1014571ab478c659af2b08c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t10-c-e-ms-20261116-prw-01-r1",
                  "nativeExportSha256": "247facdc01e9ad9d70d5e406cb27e46304ff8d4a41594cc3fbd1ce126bf29018",
                  "pdfSha256": "5efc5fc4e0b907ce36d5176efe7fb188e0fabc86c0e0168f1f4d82eb17f6f38a",
                  "revision": 1,
                  "sourceSha256": "9548b868f27826ab58d0cb41fae128d0b8f72c6d843c121672623c68b3382d61",
                  "worksheetId": "ms-g9-prw-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T62",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3e1dbd50ab9c40debde8d01b2c93c3cf",
                  "pb": "07c2a60830574f41aa54d49296e89111",
                  "pc": "0daf689cd1014571ab478c659af2b08c"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-pbm-01-r1",
              "label": "ט׳ מצומצמת · הסתברות: מושגים בסיסיים, שכיחות יחסית ומאורע משלים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c834ab4638b84375ac5545359e97e7b4",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t10-a-e-ms-20261117-pbm-01-r1",
                  "nativeExportSha256": "a3f9d8b53f0f6b0964aa0d0bcd30b97422ba41f880635021a8c117dd1b86b5e1",
                  "pdfSha256": "ce95f7fe95dd021c245829d3e0264ca764527eb627d222accb50143db1226bec",
                  "revision": 1,
                  "sourceSha256": "3bf1113ba939120e6e6acc63f3a5ef7e6004f1544f42c8cdb412540f6e5a8298",
                  "worksheetId": "ms-g9-pbm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "2a2b25b20e5b41bfa500c2c0cc8e4c32",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t10-b-e-ms-20261117-pbm-01-r1",
                  "nativeExportSha256": "5ac188ca5f457260d1e2c08ecb0f02873cf2947856040b259488b62e9183a193",
                  "pdfSha256": "700104e21e69197e036e48dcc4621fa00aa09a3122fafc2b3b98ea2fe6ae0440",
                  "revision": 1,
                  "sourceSha256": "3438583f55a4a4c0316df5f9c86dd54a54bb2bbdce5f92eb4409a189ff401b73",
                  "worksheetId": "ms-g9-pbm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "4ddf1fe5d627446495c8de4df39dc0e5",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t10-c-e-ms-20261117-pbm-01-r1",
                  "nativeExportSha256": "840cb191abf9889bf62dddac4ae90e5f886998b8133dd7f8cf46b4c1fe6b224b",
                  "pdfSha256": "8ac9e78d9771576b83ffd21fad141675e4976acedb8afcb1f3a7cc00b80346f3",
                  "revision": 1,
                  "sourceSha256": "89cb548b7b434fc2ea8c0790fb1a03f76fef111b9e972f9b7ea6720394d2c1f0",
                  "worksheetId": "ms-g9-pbm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T92",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c834ab4638b84375ac5545359e97e7b4",
                  "pb": "2a2b25b20e5b41bfa500c2c0cc8e4c32",
                  "pc": "4ddf1fe5d627446495c8de4df39dc0e5"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 48,
          "title": "משולש ישר־זווית — התיכון ליתר",
          "description": "התיכון ליתר, המשפט ההפוך ותרגול בשילוב מרובעים ומערכת צירים. קובצי PDF בשלוש רמות.",
          "group": "geo",
          "icon": "tritick",
          "publicationMode": "pdf-only",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "eb99b4fb3e4d47f5b96e4f2dcfb10bf2",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "703b2b73edb949e4a06efa8a02d7476e",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "ce41b853212749c09efc3d466a8e9ddf",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 50,
          "title": "ישרים מקבילים — זוויות מתאימות ומתחלפות",
          "description": "המרחק בין ישרים מקבילים, זוויות מתאימות ומתחלפות, המשפט ההפוך ותנאים להקבלה, הוכחה וחישוב, גם במערכת צירים. קובצי PDF בשלוש רמות.",
          "group": "geopar",
          "icon": "star",
          "publicationMode": "pdf-only",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "221e8bbea775437bbe4ab68b4ef870fd",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "c273ce799c22473ea9baaf67404e0803",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "c68c316690dd4ea485e0b24bdbd677fb",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 51,
          "title": "זוויות חד־צדדיות בין ישרים מקבילים",
          "description": "זיהוי זוויות חד־צדדיות, סכום של 180°, משוואות, בדיקת הקבלה, סקיצה ומערכת צירים. קובצי PDF בשלוש רמות.",
          "group": "geopar",
          "icon": "star",
          "publicationMode": "pdf-only",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "69f6ddca043f42a4bfba28ebb4914b35",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "dc02a54d258e4e55990640ca1b850193",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "a808a520c70c499e94d0d1654b4c4692",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 11,
          "title": "המלבן",
          "description": "זיהוי מלבן, תכונות הצלעות והזוויות, אלכסונים, פיתגורס, שטח, היקף והוכחות.",
          "group": "geo",
          "icon": "rect2",
          "noamTopicId": "G9-T18",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T18",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-rec-01-r1",
              "label": "מלבן — תכונות ומשפטים הפוכים — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "d9db352e798e4dc78df2602580adef0b",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t11-a-e-ms-20261115-rec-01-r1",
                  "nativeExportSha256": "bfa6447dd8921210fe6393abeff01e8bea01ff6dea13e9e754b0db8c9690d095",
                  "pdfSha256": "562d22df09dd1290c32780c2a7a06ce3cd909b01f03745a1811ce4ab486ed1c5",
                  "revision": 1,
                  "sourceSha256": "b5544c8335d26441887c2d3769235b86b87cffd4e101d3274267fc7b7288e6e4",
                  "worksheetId": "ms-g9-rec-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "ea3bd0b483644b61bb001e56b8bba09d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t11-b-e-ms-20261115-rec-01-r1",
                  "nativeExportSha256": "6b8b3ccfea3d0006f5c007e225214daaa0a571dd0aa6574da337c8225b32877a",
                  "pdfSha256": "6b9bd976d0cc8eb0ae9d48e446d86d9699c8151fe7fdf7b33ef0d45768bb4a7c",
                  "revision": 1,
                  "sourceSha256": "64be0f6b1264a29175cd4ebae27c1fa2e7e6981d1e079a2a8724c51c9dec058f",
                  "worksheetId": "ms-g9-rec-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "e5c9abeff29046cd87e733db0b4debc9",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t11-c-e-ms-20261115-rec-01-r1",
                  "nativeExportSha256": "5edc0863b32fca3d5496446c1f68ad54ca874d5b8e445604b5f212a15ce6665b",
                  "pdfSha256": "aed3ad4cdeddfd7db2f49a3a454a854edbca684c60f0c1abd80d42e27e1637f9",
                  "revision": 1,
                  "sourceSha256": "3b77b54d3cf48d688072fde328824ef5af68b3fc7c06646b27e753a356bfc73c",
                  "worksheetId": "ms-g9-rec-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T95",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "d9db352e798e4dc78df2602580adef0b",
                  "pb": "ea3bd0b483644b61bb001e56b8bba09d",
                  "pc": "e5c9abeff29046cd87e733db0b4debc9"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 12,
          "title": "קדם אנליזה — מפונקציות לגרפים ובחזרה",
          "description": "קריאת גרפים, אפסים וקיצון, תחומי עלייה, ירידה, חיוביות ושליליות, טרנספורמציות, ערך מוחלט ומידול.",
          "group": "fun",
          "icon": "wave",
          "noamTopicId": "G9-T12",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T12",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-fpr-01-r1",
              "label": "תכונות פונקציה מתוך גרף ומשוואות כנקודות חיתוך · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "4ec2d0fc517b4e02a084dcf0fec826d6",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t12-a-e-ms-20261117-fpr-01-r1",
                  "nativeExportSha256": "241fce83055ab4a84c0835dad35801cf226a2f8a671132f5373f5dfdd693710f",
                  "pdfSha256": "9ef54b029ede051a5c3af400c4f34ac5a514a431934993b62e931453bddef091",
                  "revision": 1,
                  "sourceSha256": "e97ac69aa3616d3b7ff06d7a93627c04fab2d67c695fcd2de1286df7bc2e5cc9",
                  "worksheetId": "ms-g9-fpr-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "e08f4dadf35a4106965429c87b48d47a",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t12-b-e-ms-20261117-fpr-01-r1",
                  "nativeExportSha256": "c54df731ccf4a699f9c3d15f1bb0d637173ac5ac9c29122d14c416d8d3907ab6",
                  "pdfSha256": "ef14bb4fb7b6d7fa497d5744ac25b2e23d8aa46edf5b878ee380533a101ce045",
                  "revision": 1,
                  "sourceSha256": "1fc6ad35e9e559bf6e309780cb237833e74490b53a093c6628c17ecce7a43081",
                  "worksheetId": "ms-g9-fpr-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "574ba05d059a429e8037b951c7999b1b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t12-c-e-ms-20261117-fpr-01-r1",
                  "nativeExportSha256": "71c09862788c935ed737b29b9e66b0c44ecc40f3a2ae6734f060a0c21e7e7390",
                  "pdfSha256": "a82d0ad76335adcfcfe0f5ebb157deb0fa6765bacfbab4eb8507fc76019ebacb",
                  "revision": 1,
                  "sourceSha256": "527b24c98828b5f25dd20e4434fbaa820201591471a5dc8f50e6f39f1be684f9",
                  "worksheetId": "ms-g9-fpr-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T53",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "4ec2d0fc517b4e02a084dcf0fec826d6",
                  "pb": "e08f4dadf35a4106965429c87b48d47a",
                  "pc": "574ba05d059a429e8037b951c7999b1b"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-fsh-01-r1",
              "label": "הזזה ושיקוף של פונקציה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b0dcc3089dc246ef95cd9eae149f6715",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t12-a-e-ms-20261117-fsh-01-r1",
                  "nativeExportSha256": "73b9ebaf7c680860da95a364c8d05780cd6f68d04a34d0ad316c1b191bb5a10f",
                  "pdfSha256": "a98232310474fbd50db64043950ceb6474578ae55a2cdc12ee962b91b93a110d",
                  "revision": 1,
                  "sourceSha256": "337f66732e4bd8f1d793865d05f384757485bb17dbe19e6591e8b9620efada49",
                  "worksheetId": "ms-g9-fsh-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "98b790911c1f4797af701b6eff8fef1d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t12-b-e-ms-20261117-fsh-01-r1",
                  "nativeExportSha256": "af702058c0382f4742563856ea6d9e41ebbddff79991c4fb927bbedf24a9d5c6",
                  "pdfSha256": "670f581ebb7a8b549508f2ed3e4c52ff81b8f59cb903f3f25b802fad9423efd1",
                  "revision": 1,
                  "sourceSha256": "b9689eb64e59a87d878a7f16198322114b6d23f13f61958403341a127e8daa2a",
                  "worksheetId": "ms-g9-fsh-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "eaec8f2655ee4e0b939da7db4ffa24a1",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t12-c-e-ms-20261117-fsh-01-r1",
                  "nativeExportSha256": "8677aa5098b903cb0c596bfcb9dc5fa5cdf80fe6d4fac8141e326ed5e9a998b8",
                  "pdfSha256": "5bf17a2f77d07f91a7b6534feb9ca6163802f2af5082242d22c1decb3c07eab4",
                  "revision": 1,
                  "sourceSha256": "9309e2f3bad4cfd075a8c5276ace88affff3964640002095a92cb4417741e627",
                  "worksheetId": "ms-g9-fsh-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T54",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b0dcc3089dc246ef95cd9eae149f6715",
                  "pb": "98b790911c1f4797af701b6eff8fef1d",
                  "pc": "eaec8f2655ee4e0b939da7db4ffa24a1"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 13,
          "title": "המעוין",
          "description": "זיהוי מעוין, תכונות הצלעות והזוויות, אלכסונים מאונכים, שטח, היקף והוכחות.",
          "group": "geo",
          "icon": "rhomb",
          "noamTopicId": "G9-T19",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T19",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-rhb-01-r1",
              "label": "מעוין — תכונות ומשפטים הפוכים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3bae45c8b0cf41f090e5066503ae9d7b",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t13-a-e-ms-20261117-rhb-01-r1",
                  "nativeExportSha256": "e13b93dec302f80113b2baef3cb7dc23466a389d97bcf8d97402bb23f69ddc84",
                  "pdfSha256": "71a47b061aa0d5e723150645ec4fbc72a5b5bdf790177c2dc305272ba948d467",
                  "revision": 1,
                  "sourceSha256": "969e6cfee12d2282287d3194da5908fcb73820b73b4f38406d4a1cb33f231d45",
                  "worksheetId": "ms-g9-rhb-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f711290629a749cbbbef938f10380d6d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t13-b-e-ms-20261117-rhb-01-r1",
                  "nativeExportSha256": "1f028e4daf00d9e5856fd8fb2ed118b6d91f20feb310a331e848c2f6a4c7b1bb",
                  "pdfSha256": "e031f319c64fe623461326c6c407fd0e494a16a14c4d1dfbe6792971eaa05870",
                  "revision": 1,
                  "sourceSha256": "1bb06d845321585de8cd5703a0b11517b8a706c98bfcaede897b021eeec67917",
                  "worksheetId": "ms-g9-rhb-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2cc0c3f0b6f74dc4957d82ff3110dc26",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t13-c-e-ms-20261117-rhb-01-r1",
                  "nativeExportSha256": "f5a59ec371ef8f9b7d86a4e5fe9201b02568966a4a0607893981d0e86e6dcba8",
                  "pdfSha256": "dafcf51f84032cb2689043775615e85df353d28bc92f7bd1f77a9abe744d3290",
                  "revision": 1,
                  "sourceSha256": "684554afd001f8c625c85a5cc433f5c676736439d3c213f6e85c0ad1f3736e4d",
                  "worksheetId": "ms-g9-rhb-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T98",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3bae45c8b0cf41f090e5066503ae9d7b",
                  "pb": "f711290629a749cbbbef938f10380d6d",
                  "pc": "2cc0c3f0b6f74dc4957d82ff3110dc26"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-rhm-01-r1",
              "label": "ט׳ מצומצמת · מעוין: תכונות, אלכסונים ושטח עם משפט פיתגורס · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "7a2d0143a74942f187edb0e517722367",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t13-a-e-ms-20261118-rhm-01-r1",
                  "nativeExportSha256": "bb64ed0482311c35274d0912d6d63ff8e4cf3482917a1a9765cc241d05b7a5da",
                  "pdfSha256": "6071bcd72dc646f392c4f0f3e3a82e7e524f3470350f334f6181b8dfb60391f4",
                  "revision": 1,
                  "sourceSha256": "62532a08cc180f70ae0bf18c2daaf07dea6a9df9c92ad8ae536ffe86bba78073",
                  "worksheetId": "ms-g9-rhm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "0011a1c0893c4a0d84a92efb3d8f4dc8",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t13-b-e-ms-20261118-rhm-01-r1",
                  "nativeExportSha256": "bf9a29a1013bba816f6c56d6ee2e7a79dc7201e92973e2461fb309f3f3c69747",
                  "pdfSha256": "ee457f36b8a2375399b4d69bd3342b342e4c667fa974b58ddee4fd24526512b7",
                  "revision": 1,
                  "sourceSha256": "9fe22d06fa94d8db442e098de63f9044085cadd52703e7edfe34020be6fb1d75",
                  "worksheetId": "ms-g9-rhm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "fc1da3d14c5549d28f1f49411ca13fea",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t13-c-e-ms-20261118-rhm-01-r1",
                  "nativeExportSha256": "617b48889c7b28bd9a95e5581775a6e0f6543bc3e5f53a223a43a3447e3a519b",
                  "pdfSha256": "3407efffccd2fdae0a6b769e8c2d4277d3639e1aba190df53c9817979c109e32",
                  "revision": 1,
                  "sourceSha256": "b195bfe98f595f8158b3441de28bb82a84167b7ae79a0531c4009210539346fb",
                  "worksheetId": "ms-g9-rhm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T81",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "7a2d0143a74942f187edb0e517722367",
                  "pb": "0011a1c0893c4a0d84a92efb3d8f4dc8",
                  "pc": "fc1da3d14c5549d28f1f49411ca13fea"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 14,
          "title": "הריבוע",
          "description": "תכונות הריבוע, אלכסונים, פיתגורס, חישובי שטח והיקף, זיהוי ריבוע ושאלות הוכחה.",
          "group": "geo",
          "icon": "square2",
          "noamTopicId": "G9-T20",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T20",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-sqr-01-r1",
              "label": "ריבוע — תכונות וזיהוי · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "dd8c477df8bb48aca792b115348f5b8d",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t14-a-e-ms-20261117-sqr-01-r1",
                  "nativeExportSha256": "883f57ccd060f1be50459f7c9e584981ac916ad13d52fdd524c020787c2e0263",
                  "pdfSha256": "8e6b0f915946b03e9f02acb6915d3fc16fc61337008b62f9a9d915e4c242ec1b",
                  "revision": 1,
                  "sourceSha256": "766fd80a9825d5e0f2787aafc731daec7f8a0ea4b444b820f99a40ff4b1b62d5",
                  "worksheetId": "ms-g9-sqr-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "820c881f7c534d7e9b1f2d6f2eae31d8",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t14-b-e-ms-20261117-sqr-01-r1",
                  "nativeExportSha256": "71c832c1404c7ab61908ffac288024fe5037c75b89c9764069403c536a7bc0c6",
                  "pdfSha256": "2a2b2d4a9948915256d666411952ffb3b9bbaae4e5bf7d0725fda7a307241487",
                  "revision": 1,
                  "sourceSha256": "c2516717a3929a078f60c3e68c912adf61e77c87218d2e14c0cc5420e276f01b",
                  "worksheetId": "ms-g9-sqr-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "9892c8b4456341319b4672f10f5994f2",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t14-c-e-ms-20261117-sqr-01-r1",
                  "nativeExportSha256": "73cb439957524b565fa989118e471a6e620732eb3b21a4dd800ff21edcc6acdc",
                  "pdfSha256": "457ef2a181f4f4a4682776403a1f433a4e73e5e9176e81ae3c0df558f6f3522f",
                  "revision": 1,
                  "sourceSha256": "0c62ba83916ee8befcf8c8d6803a1687b4426539452795261c35099891e9e7dc",
                  "worksheetId": "ms-g9-sqr-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T99",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "dd8c477df8bb48aca792b115348f5b8d",
                  "pb": "820c881f7c534d7e9b1f2d6f2eae31d8",
                  "pc": "9892c8b4456341319b4672f10f5994f2"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261118-sqm-01-r1",
              "label": "ט׳ מצומצמת · ריבוע: תכונות, אלכסונים, שטח ומשפט פיתגורס · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "334c469b45ec4819a94e1f7ea2dfcb36",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t14-a-e-ms-20261118-sqm-01-r1",
                  "nativeExportSha256": "97402a00cbe0a5b88c2bf0998cbc8bd2694c332d5dc6df5f7b60115d818eb53e",
                  "pdfSha256": "6e617c57f71bf31eba278d47f25198b7382cf7858c41549e2be51fc4d1388f94",
                  "revision": 1,
                  "sourceSha256": "3cfd88b970883e66c997044511fe4f9a3418a8c22b018bc4b0e7a5ab92415f59",
                  "worksheetId": "ms-g9-sqm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "ff70835c7aac44fc93237bcf0025886d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t14-b-e-ms-20261118-sqm-01-r1",
                  "nativeExportSha256": "17beb201f9a81a22a4010813369819755c2471665fc57b10cf2ff7a62c3291af",
                  "pdfSha256": "11d9e3eeecf61ca480881e0e21b59fe321e17b7b4dca36b301704c8412d4a8cd",
                  "revision": 1,
                  "sourceSha256": "c9b223d978d75c5c7adb0a3bba21d8d96a503ce1d174bb43ea1c53fd6cda1cc9",
                  "worksheetId": "ms-g9-sqm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "37d77b5f26ee4055ad294e15dc1f4c0c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t14-c-e-ms-20261118-sqm-01-r1",
                  "nativeExportSha256": "c30e7eea9d5957bde6a28a5be24cd626dd0a59b6fc73ec97ab65915082e5ab61",
                  "pdfSha256": "00f0faedf4e2025b7bb2253fb6c8fb8503fb54ac0a61613e36fbb008bf2bc907",
                  "revision": 1,
                  "sourceSha256": "6e0a88a04d6bac8e0df3f5b6ecff371c9e8715a662b6dd954aad1848edd2ae49",
                  "worksheetId": "ms-g9-sqm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T84",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "334c469b45ec4819a94e1f7ea2dfcb36",
                  "pb": "ff70835c7aac44fc93237bcf0025886d",
                  "pc": "37d77b5f26ee4055ad294e15dc1f4c0c"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 39,
          "title": "הטרפז",
          "description": "זיהוי טרפז, בסיסים ושוקיים, זוויות ליד שוק, טרפז שווה־שוקיים וישר־זווית, שטח, היקף והוכחות.",
          "group": "geo",
          "icon": "star",
          "noamTopicId": "G9-T39",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T39",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-trp-01-r1",
              "label": "טרפז: שטח, גובה, היקף והשוואת שטחים — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "e3a500d6b1514ffbb91d35568e49b1ca",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t39-a-e-ms-20261115-trp-01-r1",
                  "nativeExportSha256": "2711604fcb88201b2c3ff4da27418639cac1b5c49110c4733cc7cb70206fa229",
                  "pdfSha256": "0bf17fb174a7061b3a2524db06426395626d33215ce3449feadf769670466256",
                  "revision": 1,
                  "sourceSha256": "5d49114659de8a4f127f19175996602d28c238739e9874dc5f45df32217693a6",
                  "worksheetId": "ms-g9-trp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "1d1755c92ace438a9c9b1b5cc3e62f8e",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t39-b-e-ms-20261115-trp-01-r1",
                  "nativeExportSha256": "acd628113c2df9c95facf640165ff48cc7a35905b4db9751f607bf2f38524945",
                  "pdfSha256": "6c95ca2df2d78583f8e61699f7a6d40f737d299c131d078710a89787bb2ef197",
                  "revision": 1,
                  "sourceSha256": "702d96365a2dd7b91623837d2629f14362bfe2f93faa5e7d80d39207829a105d",
                  "worksheetId": "ms-g9-trp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "a2c928a7422b46e4a6e065357e396d53",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t39-c-e-ms-20261115-trp-01-r1",
                  "nativeExportSha256": "c5c06e7e7eb28bebb7f7ae11fed8f8356e31856a8c44b256dec92d32591435d8",
                  "pdfSha256": "bc24ca57c3659e41a5579a2e29c92c423342dbbc087f3ec093f016a9539cc5f1",
                  "revision": 1,
                  "sourceSha256": "9b93993e42861a8bfd63cef7689d958a807fe4517e323ea5d6fe17976e41e37f",
                  "worksheetId": "ms-g9-trp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T78",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "e3a500d6b1514ffbb91d35568e49b1ca",
                  "pb": "1d1755c92ace438a9c9b1b5cc3e62f8e",
                  "pc": "a2c928a7422b46e4a6e065357e396d53"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-itp-01-r1",
              "label": "טרפז שווה־שוקיים — זוויות הבסיס והאלכסונים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "9a344ae17e4843d486c19d180b654a66",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t39-a-e-ms-20261117-itp-01-r1",
                  "nativeExportSha256": "2efad391a7c7b02186753286f6982305d514449fea28e1eb5cb76559456921f7",
                  "pdfSha256": "ff40fc5991f20f275805744fa8ac72cd3ede9470ef5433679030b800ac77069a",
                  "revision": 1,
                  "sourceSha256": "2cd735dc82192231d48576020985b2c65dd14228311eafda596902069f24ad3d",
                  "worksheetId": "ms-g9-itp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "15faa528161e4b54af250a9f70f82cd9",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t39-b-e-ms-20261117-itp-01-r1",
                  "nativeExportSha256": "5f904eba734a66abeb5c3d53adf4f261c3ef0e6ddaad0e8f78d98e085c17206b",
                  "pdfSha256": "be74b0aeb6de959ef7c9bc4d2dc485c21dd8bfa7270ec6fcd94586fd1bc2e433",
                  "revision": 1,
                  "sourceSha256": "9319a163e5942a37f76639d6c9389a107a464a4a531f66d23851e1e6c911ac59",
                  "worksheetId": "ms-g9-itp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "9c96ce7f46f34701befcb5b993330902",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t39-c-e-ms-20261117-itp-01-r1",
                  "nativeExportSha256": "004458b621b43d412da2027573a8008ae6c71df5e28c7ce3bac411632eddbbdb",
                  "pdfSha256": "211f55c2ca6af96ae55dbe97fe8675a3ded7a96b77f26a74cece1b3db66f4a29",
                  "revision": 1,
                  "sourceSha256": "5df1554ed9ddcf7a0616ee348d8b91d880f38bfa816af2cba2c607bdcee9e066",
                  "worksheetId": "ms-g9-itp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T80",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "9a344ae17e4843d486c19d180b654a66",
                  "pb": "15faa528161e4b54af250a9f70f82cd9",
                  "pc": "9c96ce7f46f34701befcb5b993330902"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-trp-02-r1",
              "label": "הכרת הטרפז, זוויות ליד שוק והוכחת טרפז · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "7193f26728714f8d8636012ece48bfaa",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t39-a-e-ms-20261117-trp-02-r1",
                  "nativeExportSha256": "57bba14775d198ab3c456db8d1479702a4dcb587cf83600a4a0799ff1e3ef345",
                  "pdfSha256": "60b1edb772e4be68f52a2916b682952c1706f6ef7d2f77204b47512603de6f2a",
                  "revision": 1,
                  "sourceSha256": "30a0474cc12356baaf87e02e1fff3600f709f566dc51d6a5d4d093f396b54f78",
                  "worksheetId": "ms-g9-trp-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "43c42469f72148039315d7957076bb5c",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t39-b-e-ms-20261117-trp-02-r1",
                  "nativeExportSha256": "4697a32d7f7a0b6393f8fb3694099c56e266332968889f89d621cb753dbb6995",
                  "pdfSha256": "058fb33976fc68af35e28f6a30844ffcddcb4f32ceecbd17467d1582ac7c6e18",
                  "revision": 1,
                  "sourceSha256": "591de0416982412b0af64b1ea33a441b8c7c38891c42232ed717c8fc10aba569",
                  "worksheetId": "ms-g9-trp-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "b5b5968044ec475ba118e62e1be3857f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t39-c-e-ms-20261117-trp-02-r1",
                  "nativeExportSha256": "f7fadc9338add59a9aaf536cd70c5e78ce40afca56c3ea1b81b33a4dbb2d43ed",
                  "pdfSha256": "103289876709627a13476863c42928327aeed375a5f47ee99130dd5124c3f608",
                  "revision": 1,
                  "sourceSha256": "4e513256ca5917a4d6515002aec0595988e70b7a8d48a658041aa48b96ed5b68",
                  "worksheetId": "ms-g9-trp-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T82",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "7193f26728714f8d8636012ece48bfaa",
                  "pb": "43c42469f72148039315d7957076bb5c",
                  "pc": "b5b5968044ec475ba118e62e1be3857f"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 15,
          "title": "גיאומטריה אנליטית",
          "description": "נקודות ושיקופים במערכת הצירים, מרחק ואמצע קטע, שיפוע ומשוואת ישר, שטחים וזיהוי מרובעים.",
          "group": "fun",
          "icon": "analytic",
          "noamTopicId": "G9-T08",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T08",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-agm-01-r1",
              "label": "גיאומטריה אנליטית במפות ובתכנון · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "edbb369095254f6490653fe1a35ff4af",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t15-a-e-ms-20261122-g9-agm-01-r1",
                  "nativeExportSha256": "08274cfe4b986286c7754740ab0c912729e0377992f7d89b2fbc384409274bc0",
                  "pdfSha256": "0b2fc5c8408f66e66aced0a6e9c82491cd9fc61bfdbfb93d49c5846fe3be9236",
                  "revision": 1,
                  "sourceSha256": "a53909d0f1c147933651f56d8962373d7f925ca0a038eb995d7e7039daa79b25",
                  "worksheetId": "ms-g9-agm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "defdbd05f82e4f5886ae92bd34554393",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t15-b-e-ms-20261122-g9-agm-01-r1",
                  "nativeExportSha256": "8a3027edde1ae762f44fa8720965afe5e200a870df553ec8a2de16c73c16dbd0",
                  "pdfSha256": "67709b79630e5d1d202fd738a6d1acba280cf29e754719056573250e2d042cb8",
                  "revision": 1,
                  "sourceSha256": "02399f853c0b268a19c1a15a0dc17bf098a704abc70ebafbd834244a1fb62b13",
                  "worksheetId": "ms-g9-agm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "b78501cc2efa40c3835483fa7727e323",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t15-c-e-ms-20261122-g9-agm-01-r1",
                  "nativeExportSha256": "cd1c20ebf74355933add79599a301695998552f273717c21e36dc0e7e94133d2",
                  "pdfSha256": "2692c5adad2003fb202e9100649252a7d1e03a909fd8144c058d4a46a291edcf",
                  "revision": 1,
                  "sourceSha256": "d01a04fda3a18bf0ead561d2e0abe42392ed1aaf705a0b7051a5b56b5dee7801",
                  "worksheetId": "ms-g9-agm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T121",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "edbb369095254f6490653fe1a35ff4af",
                  "pb": "defdbd05f82e4f5886ae92bd34554393",
                  "pc": "b78501cc2efa40c3835483fa7727e323"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 16,
          "title": "חוקי חזקות",
          "description": "חוקי חזקות, מעריך אפס ומעריך שלילי, פישוט ביטויים, משוואות, כתיב מדעי ויישומים.",
          "group": "alg",
          "icon": "power",
          "noamTopicId": "G9-T01",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T01",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-pow-01-r1",
              "label": "חוקי חזקות במעריכים טבעיים ואפס וחוקי שורש ריבועי · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "504f6d5a4dcc452d82040acd4022f08f",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t16-a-e-ms-20261117-pow-01-r1",
                  "nativeExportSha256": "01fe5bbc8d1fda9a87d83808cf8e674aa185f451180cdac835dcab36ede2f0eb",
                  "pdfSha256": "7ae4bbc78fb6817a4e15239fae5ec50d1a6c13be5278b33d74b4f84289bdfec2",
                  "revision": 1,
                  "sourceSha256": "a81d5f1585d80fd9f5e708027c4ea87c26dcc72e4e6cb417f00d2d9d04f116f6",
                  "worksheetId": "ms-g9-pow-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "71679d07b2424f9f8acea50fca7f5a13",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t16-b-e-ms-20261117-pow-01-r1",
                  "nativeExportSha256": "c2fb839286957fbe6f441b7d939d8c70cf4059d14e7c0c4738cee83ae66c1de1",
                  "pdfSha256": "d65bac9e898b8656238118cf2bae6747779a4a5c754caa37935c0d9329851883",
                  "revision": 1,
                  "sourceSha256": "61273d20aa1ad5411c4d9097f08451e27ef14841cafa1826c717c2d293a63e58",
                  "worksheetId": "ms-g9-pow-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "5e3746f315124a4eab2a8625c4f56d98",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t16-c-e-ms-20261117-pow-01-r1",
                  "nativeExportSha256": "47f0489943058d0f5e6ad3e47bb14bd796eccfcefd19b5d444f040b165b6aea7",
                  "pdfSha256": "a8d7e9e2ed87ed22b2cd385326418db3fea33ca413e4be14428b0ccc9c10c59f",
                  "revision": 1,
                  "sourceSha256": "6fbba35c32406799915fde42d6043343cda16b538fde8c993227da6f85fefa1c",
                  "worksheetId": "ms-g9-pow-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T91",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "504f6d5a4dcc452d82040acd4022f08f",
                  "pb": "71679d07b2424f9f8acea50fca7f5a13",
                  "pc": "5e3746f315124a4eab2a8625c4f56d98"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-pow-02-r1",
              "label": "העשרה · כתיבה מדעית של מספרים גדולים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "91341f0388e140279c8b632040afbc22",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t16-a-e-ms-20261117-pow-02-r1",
                  "nativeExportSha256": "e7ecebd6006eb1dea574958d736cc0ceb23c01284d2171c2e29c8058a6644ea2",
                  "pdfSha256": "ed7804764d77c4de954e4dbbc45af3b6ea168bc5ffcc6633a033719a18cc9d54",
                  "revision": 1,
                  "sourceSha256": "b3c03c5e2efe65f0664490b134c77930d3a19463d2b709fcf740ba0e37f0a01d",
                  "worksheetId": "ms-g9-pow-02-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a065c8ee1eb94643b7f09f62b38b1edc",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t16-b-e-ms-20261117-pow-02-r1",
                  "nativeExportSha256": "77ae386aaaf0cb2a6b02828119ccac597f9e7edeb1c35a471a2fa1a103f1c13c",
                  "pdfSha256": "6e1c6ef8a49413b50f52a5bf66ef3029bdd8bff86cf7b780a1e5ea03298cc318",
                  "revision": 1,
                  "sourceSha256": "dfa1e384f53b3732831dc01239502ffbff65d68c4365b6b84d81e1f82475096c",
                  "worksheetId": "ms-g9-pow-02-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "44e647c10a0b44aca8af3fea3d6d1e7a",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t16-c-e-ms-20261117-pow-02-r1",
                  "nativeExportSha256": "9d8125429b110a774f3e9e37c16902c832f72b48cf0e31d2a4dd6c58d56d332a",
                  "pdfSha256": "b225afe4f8e49354d6558d01ab1a9921a7bc4e134f8870592db85b9243daf871",
                  "revision": 1,
                  "sourceSha256": "d997c0a9249bc6867c33f7cf4894ef31ea4dd0793e0cb657c820d4444fa34222",
                  "worksheetId": "ms-g9-pow-02-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T83",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "91341f0388e140279c8b632040afbc22",
                  "pb": "a065c8ee1eb94643b7f09f62b38b1edc",
                  "pc": "44e647c10a0b44aca8af3fea3d6d1e7a"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 17,
          "title": "שורשים",
          "description": "משמעות השורש, אומדן ופישוט, פעולות בשורשים, תחום הגדרה, משוואות ויישומים.",
          "group": "alg",
          "icon": "root",
          "noamTopicId": "G9-T05",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T05",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-srt-01-r1",
              "label": "שורשים ריבועיים — חישוב, אומדן ומשוואות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "fc9daf9ad1fc4f1488efb9a0bc76c4d8",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t17-a-e-ms-20261122-g9-srt-01-r1",
                  "nativeExportSha256": "69ffb336b863da0f965fb27ecfe3e700f28fde03ebc1adfa51b34fe5360a9571",
                  "pdfSha256": "15f298311490cac0250c8ebac5ee2cf7ef1286ad4bf4f65ecef5ba8ed4694e3e",
                  "revision": 1,
                  "sourceSha256": "4c7986484eddad0414409767b0641dec1cdc3cfecce5907c293f4493b2bf954f",
                  "worksheetId": "ms-g9-srt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "9a0bd982f22e4f7488d7479a389831b2",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t17-b-e-ms-20261122-g9-srt-01-r1",
                  "nativeExportSha256": "4799ef7d51e3e50fc12a34fb00c30b967fcab36788b1906a225f79b3d51ebc11",
                  "pdfSha256": "8a4d6ab93f81032868596c695a86701b3135d910f768fef3e8a459cb5e96e0db",
                  "revision": 1,
                  "sourceSha256": "d2feca50b00f887f494eb02b04517e02f00852386d311729ca73e235b19fd2b0",
                  "worksheetId": "ms-g9-srt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "63ff2d1e09be48718caa2837acacbe0e",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t17-c-e-ms-20261122-g9-srt-01-r1",
                  "nativeExportSha256": "d08c6d7a3a2929bd571e36aba97b228d1e4fc0b5052f052b6d529423611626b0",
                  "pdfSha256": "c2ede9a287f7192e8fa8e7a59e22973bc6e10d84f36a7740f849540835c38642",
                  "revision": 1,
                  "sourceSha256": "12c2d683ac14f690c9bf16e6216547a660cdf99716ba8664d986a2050b858596",
                  "worksheetId": "ms-g9-srt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T122",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "fc9daf9ad1fc4f1488efb9a0bc76c4d8",
                  "pb": "9a0bd982f22e4f7488d7479a389831b2",
                  "pc": "63ff2d1e09be48718caa2837acacbe0e"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 18,
          "title": "בעיות מילוליות",
          "description": "תרגום למשוואות ולמערכות, אחוזים, תנועה, הספק, תערובות, יחסים, גילאים ומודלים ריבועיים.",
          "group": "stat",
          "icon": "speech",
          "noamTopicId": "G9-T09",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T09",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-mpl-01-r1",
              "label": "תנועה, אחוזים ואוריינות — בניית משוואות ובדיקת פתרונות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "118a99e943454534aad8a32f3a7daad3",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t18-a-e-ms-20261117-mpl-01-r1",
                  "nativeExportSha256": "9c24b03b5d7d3fdc30c607a258f59fd668f72b2c80ce41c691c43265fb272862",
                  "pdfSha256": "74e19c3324d254a8a95071b341ca0ca4209912e00c99b304efd74cadf7156d97",
                  "revision": 1,
                  "sourceSha256": "617f2e2bf4d8d2da1e39803a5763cc21a539131b999b4055adb6f9079a9a256a",
                  "worksheetId": "ms-g9-mpl-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "43f0bdb4cef24ec28d411ef45e6e52f2",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t18-b-e-ms-20261117-mpl-01-r1",
                  "nativeExportSha256": "43990bcf1b9dd42800a53921fcb71ba6c496af3f0c7e3b06f873748947b34eab",
                  "pdfSha256": "cfcd5469216b74e3e505be56b806e350054f481c17234f600fdb17e38bacfd83",
                  "revision": 1,
                  "sourceSha256": "e6613bce3fa961fb8f8b129c2a8468ac0f027698a097506d0f1d20645528e8fa",
                  "worksheetId": "ms-g9-mpl-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "a8020d798acd4627833ae91d5a7c4277",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t18-c-e-ms-20261117-mpl-01-r1",
                  "nativeExportSha256": "ca08bf6060e95520589930b29d050e047e0c05254eeb0b1659c692d8fe1691dc",
                  "pdfSha256": "6fee2e6d4d124ef78bf685c735c31484b48464f5c6300626fd03f118fdef1c07",
                  "revision": 1,
                  "sourceSha256": "04ff292a8945d5bb5f4413e80e3952576be92d93653aab5a530fd9f203bc7cdd",
                  "worksheetId": "ms-g9-mpl-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T76",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "118a99e943454534aad8a32f3a7daad3",
                  "pb": "43f0bdb4cef24ec28d411ef45e6e52f2",
                  "pc": "a8020d798acd4627833ae91d5a7c4277"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261117-wqp-01-r1",
              "label": "בעיות מילוליות המובילות למשוואה ריבועית · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "eb6695a5ebce4205a09335873dec58b0",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t18-a-e-ms-20261117-wqp-01-r1",
                  "nativeExportSha256": "2d1230b3bd2200eb68b503cc5dea37fe63d544dcf0fc4dd538231d0d34d3d7bd",
                  "pdfSha256": "be8942a6c199c41225cdf8a216dcaa019282de33489a82eb6ebd6537c10414f1",
                  "revision": 1,
                  "sourceSha256": "0d00dc637dee896ffb72300610a0dbd5a343cc02d17b7306b546b316dd3fd6cd",
                  "worksheetId": "ms-g9-wqp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "80c58693aaf84ddc967da555f8c2f8b2",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t18-b-e-ms-20261117-wqp-01-r1",
                  "nativeExportSha256": "969667a4fc788964dc92fced80b0bd69aac7657f6e72b8b9f04cc47f0cd2c014",
                  "pdfSha256": "1ee3b6b18c8447dad4c7dfa9f1d0edb19711ea6515bde86a24735397361cc3a8",
                  "revision": 1,
                  "sourceSha256": "26037c53699c449987e6515cfa0c70779cff9d770173299d5869dcdbc2996d80",
                  "worksheetId": "ms-g9-wqp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "421ed812b2364810983e4fbb3b433a7f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t18-c-e-ms-20261117-wqp-01-r1",
                  "nativeExportSha256": "b4dddb4f026cca5433dabeb48a14313df91155edfb3adf13998d3c568bf12f59",
                  "pdfSha256": "d6ba39e50bda88eca806a4cdc26a605efcaef8bf4a2abd1f0bc30714d9264858",
                  "revision": 1,
                  "sourceSha256": "85b76e2b93b4624191f02ff3814b62945d2ac708e6e59259262cab6cf1849718",
                  "worksheetId": "ms-g9-wqp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T73",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "eb6695a5ebce4205a09335873dec58b0",
                  "pb": "80c58693aaf84ddc967da555f8c2f8b2",
                  "pc": "421ed812b2364810983e4fbb3b433a7f"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 52,
          "title": "משימות אוריינות — מודל מתמטי בהקשר מציאותי",
          "description": "משימות מהחיים: השוואת הצעות מחיר, שטחים, משפט פיתגורס ומשוואה ריבועית בהקשר, בניית מודל והחלטה מנומקת. קובצי PDF בשלוש רמות.",
          "group": "stat",
          "icon": "speech",
          "publicationMode": "pdf-only",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "4b17f470a73c4aa481c37ed580475f64",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "19fe882096f24455b25d132832048557",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "956a9a595952409ab7c5bc92aba46515",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 40,
          "title": "דמיון משולשים — משפט ז.ז וחישובים",
          "description": "זיהוי דמיון לפי שתי זוויות, התאמת צלעות וחישוב אורכים באמצעות יחס הדמיון.",
          "group": "geo",
          "icon": "twotri2",
          "noamTopicId": "G9-T40",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T40",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-smm-01-r1",
              "label": "ט׳ מצומצמת · צורות דומות, הגדלה והקטנה ומשפט דמיון ז.ז · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "6ee45ad9771a46e49841fbf312cf9dd5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t40-a-e-ms-20261117-smm-01-r1",
                  "nativeExportSha256": "a58d248602aa1d25531a2e2a5deeb3391007b71ee50ae29598951a93d355e6b4",
                  "pdfSha256": "544dc0fd90c343b4e07e57b97f543bc18b3e5beba1be1fa970f5bdca9dd8fc36",
                  "revision": 1,
                  "sourceSha256": "fad1ee7e38df158fd764be72c4317fbb10bf65c40cd8c4ba8bcc77fab01a2d6b",
                  "worksheetId": "ms-g9-smm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "291828fdd1584690a912586c9c08c8fc",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t40-b-e-ms-20261117-smm-01-r1",
                  "nativeExportSha256": "9906b2d9a6f7173581d39b9f05eac7a2d9a353e9a21e9369ce27de9fe86d27e6",
                  "pdfSha256": "876c454e90707196438f3e78511837564e916cf98fccea3b3ba75fe15eba50df",
                  "revision": 1,
                  "sourceSha256": "16fa077a8b34e3aec5e9b4ae3ebe52857d40d0e78ed64e7332d44af51cbd53b6",
                  "worksheetId": "ms-g9-smm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "31ce1cff833245b48a1ce3480688c8c6",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t40-c-e-ms-20261117-smm-01-r1",
                  "nativeExportSha256": "3873b0365af267db231ffad35ddccf017b6b30d99ce6219b9de9683e9f93f2b0",
                  "pdfSha256": "47adf5db2dc223243be950432eae446897f867c9415db0ae9d6ef6e4874f303e",
                  "revision": 1,
                  "sourceSha256": "e296d8bed1c1b03aba6f0bf4a167aabe607e8bceefe7b915de236fc8f1d01053",
                  "worksheetId": "ms-g9-smm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T47",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "6ee45ad9771a46e49841fbf312cf9dd5",
                  "pb": "291828fdd1584690a912586c9c08c8fc",
                  "pc": "31ce1cff833245b48a1ce3480688c8c6"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 19,
          "title": "דמיון משולשים",
          "description": "יחס דמיון, התאמת צלעות וזוויות, חישוב אורכים חסרים וקנה מידה.",
          "group": "geo",
          "icon": "twotri2",
          "noamTopicId": "G9-T32",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T32",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-sim9-01-r1",
              "label": "דמיון משולשים: יחס שטחים ושטחים שנותרו — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "11e0c8c7852c40ae92322d93add6b065",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t19-a-e-ms-20261115-sim9-01-r1",
                  "nativeExportSha256": "a374217eeca0baac7a2b2328d94d25b10c9cc6666f69ab84cd58b98c5e6ed417",
                  "pdfSha256": "5c7b1a8db41d2f004f3e915b3782d603cb2604c4014d2a615c55a5f0263de802",
                  "revision": 1,
                  "sourceSha256": "700897bcb68bb73c5fcad91385a94776239b71870cd78b16d432b4c5cd349f10",
                  "worksheetId": "ms-g9-sim-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "d860019845524719af4b615bd86f79c7",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t19-b-e-ms-20261115-sim9-01-r1",
                  "nativeExportSha256": "4807075cc74348d30d707a042ec7e454ed929afa36f1b16286992583c4078de7",
                  "pdfSha256": "71872b5cae73937c4a3fb38a8a2ac9b68b165675e3c33efcd6a390ff8f71e251",
                  "revision": 1,
                  "sourceSha256": "0fcd41a6279170d29654674e37fd383a7131b8b8a36ace4fee8cb867185e1fd4",
                  "worksheetId": "ms-g9-sim-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "0c977c7773864510886049c01c92280e",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t19-c-e-ms-20261115-sim9-01-r1",
                  "nativeExportSha256": "c564ef8d2546fd5cb7ca1d513971c791996b18be926ba0c2c60370f0ae72447a",
                  "pdfSha256": "195ebd2d8c32bbb294059254fbe26e71f287988f293867440377f69627983a9c",
                  "revision": 1,
                  "sourceSha256": "81212ac9320d8c1173f443ecaeba9bddfa3edf2e1e52e8c451afa38fbc682f43",
                  "worksheetId": "ms-g9-sim-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T79",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "11e0c8c7852c40ae92322d93add6b065",
                  "pb": "d860019845524719af4b615bd86f79c7",
                  "pc": "0c977c7773864510886049c01c92280e"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 20,
          "title": "מעבר לחטיבה העליונה",
          "description": "חזרה ממוקדת לקראת כיתה י׳ — אלגברה, פונקציות וגיאומטריה, כהכנה ללימוד ברמת 4–5 יח״ל.",
          "group": "bridge",
          "icon": "steps",
          "noamTopicId": "G9-T13",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T13",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "bridgePrintEvidence": {
                "freezeSha256": "449a3d445c093f5ac3d57e9aa12cc8cd58233680cedb07d8465fdbca6cb180c6",
                "independentReviewSha256": "aaa49023317ad51cac5c7f6464c1d58b2c6c6f7448ad29bf79f9622654f44f5b",
                "kind": "regular-grade-9-bridge",
                "stockPrintChecksSha256": "5bfd14978c567ba7f7409fbe274294791a5a6919576c2675706c2c140e9bcfa9"
              },
              "editionId": "ms-20261122-g9-trn-01-r1",
              "label": "מעבר לחטיבה העליונה · תוכנית רגילה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "70ef52d55d6744cfb2bde39541941fed",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t20-a-e-ms-20261122-g9-trn-01-r1",
                  "pdfSha256": "09225ad4f9af07be10729b806f16bc5316cd71c3bbd3ef95b1b54e9f8e50c3c1",
                  "revision": 1,
                  "sourceSha256": "89fac340f3e67106fd872117082f100358be16a82049096cc1966fd618c3dfbb",
                  "worksheetId": "ms-g9-trn-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "f8263d291bcc4bf884ea661e74e683a5",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t20-b-e-ms-20261122-g9-trn-01-r1",
                  "pdfSha256": "8528d92db0528acb4f3e269462d27ebe9d268ae0b96d8d7405f8c2e491bd461f",
                  "revision": 1,
                  "sourceSha256": "be935bc7ecf8b6cbfa7f063ddb77d5e5e86d2d7dcb1d3f44436c8b6979fc0f63",
                  "worksheetId": "ms-g9-trn-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "ece7fe812c574192a3aea4c9f121442b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t20-c-e-ms-20261122-g9-trn-01-r1",
                  "pdfSha256": "319f376e80cb8f43787c46329e7ed6313852b4e757cbc2c597591b7d6e71e565",
                  "revision": 1,
                  "sourceSha256": "3b4b15e81a17944c0fee62a31c023bb3e4cc3aafecd4deccf65a5500bb6e8e8d",
                  "worksheetId": "ms-g9-trn-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T134",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "70ef52d55d6744cfb2bde39541941fed",
                  "pb": "f8263d291bcc4bf884ea661e74e683a5",
                  "pc": "ece7fe812c574192a3aea4c9f121442b"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 21,
          "title": "משולשים מיוחדים — חזרה מכיתה ז׳",
          "description": "תרגול ברמת כיתה ז׳ בזיהוי משולשים שווי־שוקיים, שווי־צלעות וישרי־זווית ובשימוש בתכונותיהם.",
          "group": "spiral",
          "icon": "tritick",
          "noamTopicId": "G9-T14",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "650ad39b6ea141b4b5c19e377c6e8544",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "5d08961c3e254034ae218fb538d92efd",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "f2d78978ee4b4674868c14eca5f8e535",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": "G9-T14",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {
              "pa": "650ad39b6ea141b4b5c19e377c6e8544",
              "pb": "5d08961c3e254034ae218fb538d92efd",
              "pc": "f2d78978ee4b4674868c14eca5f8e535"
            },
            "sourceGrade": 7,
            "sourcePrefix": "G7-T15",
            "sourceTitle": "משולשים מיוחדים — כיתה ז׳"
          }
        },
        {
          "id": 22,
          "title": "משולש שווה־צלעות — העמקה ורשות — לכיתה ט׳",
          "description": "תכונות וסימטריה, גובה ותיכון ושאלות אתגר ורשות. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "star",
          "noamTopicId": "G9-T16",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T16",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T16",
            "sourceTitle": "משולש שווה־צלעות — העמקה ורשות — כיתה ז׳"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-eqt-01-r1",
              "label": "משולש שווה־צלעות — העמקה ורשות — לכיתה ט׳ · תוכנית רגילה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "c2d6c79bbd0741329d05c1bc440fa407",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t22-a-e-ms-20261122-g9-eqt-01-r1",
                  "nativeExportSha256": "e2af47d036a8c8a224830de091aa01ae9fc156ad73f72910d90382b5cbe0d150",
                  "pdfSha256": "f2dec9ea4e4e0a67156ba06e45f38d3005f3e13aad2a822bcd3c0219c6deccc6",
                  "revision": 1,
                  "sourceSha256": "8972ddcaaaa150e2a5f1c49c4a92280386868708b2c9c29fee8eb9fd4617f3a4",
                  "worksheetId": "ms-g9-eqt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "890d861b53e5444ca4f9901cc395157f",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t22-b-e-ms-20261122-g9-eqt-01-r1",
                  "nativeExportSha256": "dc320ad0a05391c6bbfde4b4fbe4a5643ae12fc49d596b84da1d34c5fd1bbae5",
                  "pdfSha256": "69925eceaf71abe61c587664a3c7a3f5c63e285cc684aa010173708886c9d83e",
                  "revision": 1,
                  "sourceSha256": "463545dbd9a89461b947f727227c60e8460e4b16a42151d679a208c7fb39bbbc",
                  "worksheetId": "ms-g9-eqt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "06601c9fbbe846438df5c322225b123e",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t22-c-e-ms-20261122-g9-eqt-01-r1",
                  "nativeExportSha256": "e59751186c5f97a7abb4ce324bb467b1035379d359e743e55971ee9db95051eb",
                  "pdfSha256": "166ba90a66c7fe24d34033b6bf1aef8a336cc8e5be59c6c93dcf3d26e12388d0",
                  "revision": 1,
                  "sourceSha256": "647017388494ffb38e8815be3cd23ac29be1b88573c36784fa0c162f7c009a10",
                  "worksheetId": "ms-g9-eqt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T132",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "c2d6c79bbd0741329d05c1bc440fa407",
                  "pb": "890d861b53e5444ca4f9901cc395157f",
                  "pc": "06601c9fbbe846438df5c322225b123e"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 23,
          "title": "מצולעים חופפים וטרנספורמציות — לכיתה ט׳",
          "description": "הזזה, שיקוף וסיבוב, זיהוי מצולעים חופפים והתאמת קודקודים. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "twotri",
          "noamTopicId": "G9-T21",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T21",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T17",
            "sourceTitle": "מצולעים חופפים וטרנספורמציות (גיאומטריה) — כיתה ז׳"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g9-cpt-01-r1",
              "label": "מצולעים חופפים והעתקות לכיתה ט׳ · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "fa74f2e2a3694ecaa2ff5a438edcf69f",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t23-a-e-ms-20261123-g9-cpt-01-r1",
                  "pdfSha256": "09360f9ca165af3cdd63867322f59fbc6157660503fe6212c1391e58fede09ff",
                  "revision": 1,
                  "sourceSha256": "2c3dd0c3a6afd8c621f67e4563865f42935f840b87ec23be728648dc28fd1e77",
                  "worksheetId": "ms-g9-cpt-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "71d8470342854d1ca052932a90a918ec",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t23-b-e-ms-20261123-g9-cpt-01-r1",
                  "pdfSha256": "44826efa5c3dcc53066de54f423af3d21dbcfba3e8fe6e72c2097ffe79035f74",
                  "revision": 1,
                  "sourceSha256": "bfc268c7e83cb835db3304001aeddf6a43db7b49676aea6d7afaa5d8b7166be1",
                  "worksheetId": "ms-g9-cpt-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "d5be315e79744591a7992890478c93f3",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t23-c-e-ms-20261123-g9-cpt-01-r1",
                  "pdfSha256": "7c303b1d8897885873b066f67ecad8c2238b64f8001b609a695928c3005e65e2",
                  "revision": 1,
                  "sourceSha256": "5d1f2fe7c962821ea0e2426e80160fa8e7826db7c3f71fb36ea5aed30e0bd626",
                  "worksheetId": "ms-g9-cpt-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T133",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "fa74f2e2a3694ecaa2ff5a438edcf69f",
                  "pb": "71d8470342854d1ca052932a90a918ec",
                  "pc": "d5be315e79744591a7992890478c93f3"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "1afdc565c65a12c5c24e6de0c84d0593010151d94d7d1db32baafa2e80f06b79",
                "independentReviewSha256": "174923e4a08079183262c4aa74b22528795bf5d6243057b207e427a5dfb01fc1",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 24,
          "title": "פיתגורס חלק 1 — היכרות וחישוב — לכיתה ט׳",
          "description": "משפט פיתגורס, ניצבים ויתר, חישוב צלע חסרה ובדיקה אם המשולש ישר־זווית. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "pythag",
          "noamTopicId": "G9-T22",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T22",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T42",
            "sourceTitle": "פיתגורס — היכרות וחישוב — כיתה ז׳"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-pyb-01-r1",
              "label": "משפט פיתגורס — חישוב צלעות ובדיקת זווית ישרה · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "67fc61b1801b44c1a6a4f8ca369ea2f7",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t24-a-e-ms-20261122-g9-pyb-01-r1",
                  "nativeExportSha256": "e3e89a74836c7e4cc8c742f2b28a35eb75db2bee23bb4418b6de432b64798c8b",
                  "pdfSha256": "8213aa8551ea56279d2758270b789a94c08ecc9a6fb8fb549e7df693f3e5a385",
                  "revision": 1,
                  "sourceSha256": "24525ad3a1b627c70aee78101b10845a37d1d3c8e466ac431e473581b7f0dd92",
                  "worksheetId": "ms-g9-pyb-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "529039366a6e4843a4412c99f6101cba",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t24-b-e-ms-20261122-g9-pyb-01-r1",
                  "nativeExportSha256": "5dc44db3f8c23229b88a82aa6d4d5ac69dfd9b183d8a9450f22ac8eac4c31a76",
                  "pdfSha256": "80fdc93b68d0fe003263633b0106c56decadca4a6fd796ee0d870e1b263546a5",
                  "revision": 1,
                  "sourceSha256": "f7cbb536466e54749d19f33dd03c6596905fde60f1064ebe372025bc1e00ef95",
                  "worksheetId": "ms-g9-pyb-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c436bb4a33ea46e8b0ba681b8bbdae1f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t24-c-e-ms-20261122-g9-pyb-01-r1",
                  "nativeExportSha256": "490ba5fe5aecada1fa05f509bcd7fa0e597b5492d1062da810420100c9de533d",
                  "pdfSha256": "4ab3d9b9f014a379bf3a70d4e6f112018c7b45e49803f10277f26640ba50a284",
                  "revision": 1,
                  "sourceSha256": "d086eaae9aacb0ad96ced89635b111ca5e0ffbec7cd4d7ef18652afd9f24c216",
                  "worksheetId": "ms-g9-pyb-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T123",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "67fc61b1801b44c1a6a4f8ca369ea2f7",
                  "pb": "529039366a6e4843a4412c99f6101cba",
                  "pc": "c436bb4a33ea46e8b0ba681b8bbdae1f"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 25,
          "title": "פיתגורס חלק 2 — שימושים — לכיתה ט׳",
          "description": "שימוש בפיתגורס במלבן, בטרפז, בגובה משולש ובבעיות מהחיים. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "pythag",
          "noamTopicId": "G9-T23",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T23",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T43",
            "sourceTitle": "פיתגורס חלק 2 — שימושים (גיאומטריה) — כיתה ז׳"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-pya-01-r1",
              "label": "יישומי משפט פיתגורס · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3028ca3c9e3d4160979de0cbe1df72a2",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t25-a-e-ms-20261122-g9-pya-01-r1",
                  "nativeExportSha256": "647d60b44df59c5b046035d018c72032480fc2acd60575ad88d0f74457c333c4",
                  "pdfSha256": "294ad30e324eb14f2d5f774bcfcb43daff89c1bd214921567ff6fa074d669dd5",
                  "revision": 1,
                  "sourceSha256": "c0c6673321b349379deb602be81aea34c2736ef72f3d6418111ce88d2cfb0df6",
                  "worksheetId": "ms-g9-pya-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a3372068df104d64a72129ed11a2bdc8",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t25-b-e-ms-20261122-g9-pya-01-r1",
                  "nativeExportSha256": "23dc75dd3f6d0331e0fe162d6ffed4f77dc6cf221bdfc7146fd28f58e162b333",
                  "pdfSha256": "2db83cf8d1ca83c8cfa05dd55d9b7e9c485cbb83a1e03ecf9d269434c53564ca",
                  "revision": 1,
                  "sourceSha256": "83f6566a6631f327883b858e3c3599dc51935c2e15e6189e6ed483e3059b31d3",
                  "worksheetId": "ms-g9-pya-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "32015b8fe73544d6b3c82c9794de45cf",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t25-c-e-ms-20261122-g9-pya-01-r1",
                  "nativeExportSha256": "3439e1c8a713d081e3a13d68864db59f7e382ec8bd2825d2a56d1387948aec53",
                  "pdfSha256": "a267cba93e7e7df777da044517dacae4457e351cad843b5efc0a1ecd592b8ee1",
                  "revision": 1,
                  "sourceSha256": "2ec8a9c5c33cccd74e696b190604105e2d67ef9c990aef163e7be9f35d94be18",
                  "worksheetId": "ms-g9-pya-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T124",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3028ca3c9e3d4160979de0cbe1df72a2",
                  "pb": "a3372068df104d64a72129ed11a2bdc8",
                  "pc": "32015b8fe73544d6b3c82c9794de45cf"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 26,
          "title": "שטח מלבן וריבוע — העמקה — לכיתה ט׳",
          "description": "חישובי שטח, מציאת צלע חסרה, יחידות שטח ובעיות מורכבות. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "gridrect",
          "noamTopicId": "G9-T24",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T24",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T18",
            "sourceTitle": "שטח מלבן וריבוע — העמקה — כיתה ז׳"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-rsa-01-r1",
              "label": "שטח והיקף של מלבן וריבוע · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "93830b9facc14c5f981eea9b567b7bb2",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t26-a-e-ms-20261122-g9-rsa-01-r1",
                  "nativeExportSha256": "c06117dc4ce35ca338b183c19146d5d1c71db09655abb1dca23957b744872614",
                  "pdfSha256": "a7cb01e1a7de3d5b1d01956cf4d968237f3a107d3ab3336bbf60cda9ca31967c",
                  "revision": 1,
                  "sourceSha256": "22186f17ac736293eead9f77c9bbde869b775242cfb56819fa2cdbd1aeb1fbf3",
                  "worksheetId": "ms-g9-rsa-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "1ff631391a35427ea4199bae77806dee",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t26-b-e-ms-20261122-g9-rsa-01-r1",
                  "nativeExportSha256": "590835f3da52df52e8b3baf18ea4c5f7e6ab55c7e431e323bcd8335ed33a5d2b",
                  "pdfSha256": "a6c66e3c8c85e0688b437fc30961adf47f87db11f9092b66280296db8c26e6a5",
                  "revision": 1,
                  "sourceSha256": "65294589d2747c51654435004b5d73027ab63a28dc5e69cc542ddb63ef72f5f7",
                  "worksheetId": "ms-g9-rsa-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "850840e969c046228e01e4f4c722fc7f",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t26-c-e-ms-20261122-g9-rsa-01-r1",
                  "nativeExportSha256": "2a48824cbbec2a3402a50a875f9507e1743a9804e9eb345a048d4284983e3f65",
                  "pdfSha256": "ca1f7dbe84e8afcc89621b01ffbd4b906afc7420d3001dcb343c215021696ab5",
                  "revision": 1,
                  "sourceSha256": "0b25ee4b545cac8388dad814333fb74a491de6b28fa05a4df27fd3a4a82e08af",
                  "worksheetId": "ms-g9-rsa-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T125",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "93830b9facc14c5f981eea9b567b7bb2",
                  "pb": "1ff631391a35427ea4199bae77806dee",
                  "pc": "850840e969c046228e01e4f4c722fc7f"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 27,
          "title": "שטח משולש — העמקה — לכיתה ט׳",
          "description": "בסיס והגובה המתאים לו, גבהים במשולש קהה־זווית וחישובי שטח הפוכים. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "tridash",
          "noamTopicId": "G9-T25",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T25",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T19",
            "sourceTitle": "שטח משולש – העמקה"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-tra-01-r1",
              "label": "שטח משולש — העמקה — לכיתה ט׳ · תוכנית מצומצמת · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "5ef94b5f4a94499ebbeb01f3954f68d2",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t27-a-e-ms-20261122-g9-tra-01-r1",
                  "nativeExportSha256": "99cf552414fb62d6da0a3c866bc0a09e4ef2bf540a10a9c593fca825f208d19c",
                  "pdfSha256": "eb6df02660bee9f7972f960e6a6f88c6a22c9ff9e8636088c3d68172a49dedb0",
                  "revision": 1,
                  "sourceSha256": "8f7a237e6bff8747742f94bd7d099a71cb855e8bc50b6cb32481724b6a1b398a",
                  "worksheetId": "ms-g9-tra-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "de82062ffff146ffab1484c4e11ee917",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t27-b-e-ms-20261122-g9-tra-01-r1",
                  "nativeExportSha256": "20612d56cb8bfdc84ebe06eef149265b9f555e45f84be9f9b8fbe006914099c9",
                  "pdfSha256": "5fe390dab0d95dde600d178af10192b7b2a35e3d03b23f10ad3055377d1d20d6",
                  "revision": 1,
                  "sourceSha256": "04af68c867aef6a2d2a52a0a9df257ba58faf4ab3250ce73af46858af74e9a51",
                  "worksheetId": "ms-g9-tra-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "793ef32a92644328812a1834556855fb",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t27-c-e-ms-20261122-g9-tra-01-r1",
                  "nativeExportSha256": "64754c17a5300cd33d204a6e58f840929533e35225e326a929a0e94ff9d81ef0",
                  "pdfSha256": "48d0d3edcb03c1fa5d5e543226c6e668098db659b984adb7e198f36e3a2e0798",
                  "revision": 1,
                  "sourceSha256": "6175ea496a402c38dc0da5affb71d9deb64a4a55e0d2a634a7a54febd37b91aa",
                  "worksheetId": "ms-g9-tra-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T126",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "5ef94b5f4a94499ebbeb01f3954f68d2",
                  "pb": "de82062ffff146ffab1484c4e11ee917",
                  "pc": "793ef32a92644328812a1834556855fb"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 28,
          "title": "שטחים ב׳ חלק 1 — מקבילית וטרפז — לכיתה ט׳",
          "description": "נוסחאות שטח מקבילית וטרפז, זיהוי הגובה ומציאת נתון חסר. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "pgram",
          "noamTopicId": "G9-T26",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T26",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T45",
            "sourceTitle": "שטחי מקבילית וטרפז — כיתה ז׳"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-pta-01-r1",
              "label": "שטחים ב׳ חלק 1 — מקבילית וטרפז — לכיתה ט׳ · תוכנית מצומצמת · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "3218b33c4e34498097bbd3063341baab",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t28-a-e-ms-20261122-g9-pta-01-r1",
                  "nativeExportSha256": "262219c58e80bb9402772505be1a54a380ed85b6c56bfb77df165f42cbda8e9e",
                  "pdfSha256": "ccc2d67ed7ccb5b723af0e110698672632728c551840dfefe781c362ddc74358",
                  "revision": 1,
                  "sourceSha256": "2d0e2d8549f9be495be64c3f872477942945059b70ccdf22a8a51973fa3989f8",
                  "worksheetId": "ms-g9-pta-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "d89ea84851f94427a54b75c6b659f7bd",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t28-b-e-ms-20261122-g9-pta-01-r1",
                  "nativeExportSha256": "ec280d6260b4fc266c2f93bff603e926cc5029d66a724de4f9da1ae7c0cac57d",
                  "pdfSha256": "16d887016021291a9b9b7590e77369688abd2a6ca66fe1974bf56d1b6a482f98",
                  "revision": 1,
                  "sourceSha256": "8b51715da3beaf55e4c8d9fa2342ac17dfbabc74a0090d030d0e406b9592f430",
                  "worksheetId": "ms-g9-pta-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "1251cb229f1c4d1da005ec4d2ad9e3fc",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t28-c-e-ms-20261122-g9-pta-01-r1",
                  "nativeExportSha256": "5c9608886f190a8d2b227978ffa34c268f5ebd3712275db1a96c3ab15044df33",
                  "pdfSha256": "a8d5be83ce6d37780b63317cfc58f464f2aed98055505004d103f1d3766dcdac",
                  "revision": 1,
                  "sourceSha256": "7e7522f86c336cc5dba3d7d296b710977af08a5b22d335b4eb611a67881749e8",
                  "worksheetId": "ms-g9-pta-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T127",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "3218b33c4e34498097bbd3063341baab",
                  "pb": "d89ea84851f94427a54b75c6b659f7bd",
                  "pc": "1251cb229f1c4d1da005ec4d2ad9e3fc"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 29,
          "title": "שטחים ב׳ חלק 2 — מצולעים מורכבים — לכיתה ט׳",
          "description": "פירוק לצורות מוכרות, חיסור שטחים ושאלות משולבות. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "lshape",
          "noamTopicId": "G9-T27",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T27",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T46",
            "sourceTitle": "שטחי מצולעים מורכבים — כיתה ז׳"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-cpa-01-r1",
              "label": "שטחים ב׳ חלק 2 — מצולעים מורכבים — לכיתה ט׳ · תוכנית מצומצמת · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "89031b6ae48d4639b9ff71729f2e8003",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t29-a-e-ms-20261122-g9-cpa-01-r1",
                  "nativeExportSha256": "70e44e8c38ad3554c745bebcfa15effa6afc750ea6c5c58101922a8cb396af8b",
                  "pdfSha256": "cc2f9c5fd329f5f7034cab49426bb30a4e5b5b7d572917119d5cf87ae9df1306",
                  "revision": 1,
                  "sourceSha256": "a7c420302905da7b7373a2846e6884ea3c7e022783c12c754236b1f9d9d0be8a",
                  "worksheetId": "ms-g9-cpa-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "47183850b54f409ea925fb9c974d5d07",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t29-b-e-ms-20261122-g9-cpa-01-r1",
                  "nativeExportSha256": "9b0f66bbbc3fc38aa34b2765af302726557a791c358bf3e8e638971b954df53c",
                  "pdfSha256": "27f60ae225252df071d94d5c1740764f3e7db68b6d3014772f787b10ea54d40d",
                  "revision": 1,
                  "sourceSha256": "8d3a973de7e30d28d3312ccca41141c056b32d67a4b1c99e4b2d5766d58da217",
                  "worksheetId": "ms-g9-cpa-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "44ed6fb10fa949f792d6eae83b6bb1ab",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t29-c-e-ms-20261122-g9-cpa-01-r1",
                  "nativeExportSha256": "4ed9ab7df0d8e51d9634b3d58e1f746292b1d6570d9f0a271bb811b54e639880",
                  "pdfSha256": "4774f32c778db6d3bb71daa9fecccfc21ea4fccf6822045a9ffc47d3de3c95d2",
                  "revision": 1,
                  "sourceSha256": "aa5d3aa8927cb2ea7ea745ead41615ca53ec80e72346bf617b6fd9816c567692",
                  "worksheetId": "ms-g9-cpa-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T128",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "89031b6ae48d4639b9ff71729f2e8003",
                  "pb": "47183850b54f409ea925fb9c974d5d07",
                  "pc": "44ed6fb10fa949f792d6eae83b6bb1ab"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 30,
          "title": "מנסרה משולשת חלק 1 — מבנה ונפח — לכיתה ט׳",
          "description": "זיהוי המנסרה, בסיסים, מקצועות וגובה, חישוב נפח ומציאת נתון חסר. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "prism",
          "noamTopicId": "G9-T28",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T28",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T47",
            "sourceTitle": "מנסרה משולשת חלק 1 — מבנה ונפח"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g9-tpv-01-r1",
              "label": "מנסרה משולשת לכיתה ט׳ — מבנה ונפח · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "278a8cb61d83478cb7ba0d0c770629d5",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t30-a-e-ms-20261123-g9-tpv-01-r1",
                  "pdfSha256": "86e4c66462abf7144e678542cfa20d6d7c8093420e34728a603086dfd1d2cbd5",
                  "revision": 1,
                  "sourceSha256": "e93e4cec660f6e47b5279feb2c8dd8ab4e2543674915b0ad1456e3b07e491548",
                  "worksheetId": "ms-g9-tpv-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a1d9b492dbfc4a93b66aea959115c088",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t30-b-e-ms-20261123-g9-tpv-01-r1",
                  "pdfSha256": "3c6dfa50ffbf515251d04780dda3a44b29779a0b368a4f96d13ed9984dc77927",
                  "revision": 1,
                  "sourceSha256": "acb724f76e07c5c98069779724102fbd15c6f3c51d1eb4c58a916f061b94c35c",
                  "worksheetId": "ms-g9-tpv-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "a1cbd818e8fd43bbb7485a9574a82f54",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t30-c-e-ms-20261123-g9-tpv-01-r1",
                  "pdfSha256": "42d992903ee5b153d6d7ed5757cc4743cbf54d3ba10ce2d60586b5ce0ffbe883",
                  "revision": 1,
                  "sourceSha256": "b0b3c03a3d2c7ffbda2074d4503ec6efbb953e6bf650ab5cb1c1f4ba618139f5",
                  "worksheetId": "ms-g9-tpv-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T129",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "278a8cb61d83478cb7ba0d0c770629d5",
                  "pb": "a1d9b492dbfc4a93b66aea959115c088",
                  "pc": "a1cbd818e8fd43bbb7485a9574a82f54"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "e25c5503e01eedf010e3ec5493b0edcd17fd7f49296861adfefb83577c42be25",
                "independentReviewSha256": "8a6c9973ab01de8df5bc0545bf4dee559516203bc4c62634302b73cf335bd44f",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 31,
          "title": "מנסרה משולשת חלק 2 — שטח פנים — לכיתה ט׳",
          "description": "פריסת המנסרה, שטח המעטפת, שטח הבסיסים ושטח הפנים הכולל. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "prism",
          "noamTopicId": "G9-T29",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T29",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T48",
            "sourceTitle": "מנסרה משולשת חלק 2 — שטח פנים"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261123-g9-tps-01-r1",
              "label": "מנסרה משולשת לכיתה ט׳ — שטח פנים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "bf4ad7e853ac406ebd8f7ef68cee3e67",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t31-a-e-ms-20261123-g9-tps-01-r1",
                  "pdfSha256": "c634675a92193983b67f511b7696214c49c91e8799a5a9b2d505153dba8d2f63",
                  "revision": 1,
                  "sourceSha256": "34b68d0232f42cd9667edd942bb2671b56e8b720b1d29152e9e96aaf7c0b45bf",
                  "worksheetId": "ms-g9-tps-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "4514135935074822968a6a546665aeab",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t31-b-e-ms-20261123-g9-tps-01-r1",
                  "pdfSha256": "b8a7ee52c93a195a5a63fd9865160edb0c2855661da995bc4b8adc6d6f2fc431",
                  "revision": 1,
                  "sourceSha256": "c136a7dd03ae31c84ce5954b6332fbfa68201359a534823acf42373ae0c51d66",
                  "worksheetId": "ms-g9-tps-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "b7c0328a73784f7e9cdae2aab583f859",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t31-c-e-ms-20261123-g9-tps-01-r1",
                  "pdfSha256": "5f6ee8211a75c0a6cceba895753e8a77d26a963a5f09f7a688990a79fcbbae77",
                  "revision": 1,
                  "sourceSha256": "83040759d436eb76da7500ded7893203f33d41f7b5f5a02662901b8eb3854e2c",
                  "worksheetId": "ms-g9-tps-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T130",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "bf4ad7e853ac406ebd8f7ef68cee3e67",
                  "pb": "4514135935074822968a6a546665aeab",
                  "pc": "b7c0328a73784f7e9cdae2aab583f859"
                }
              },
              "status": "published",
              "studentPrintEvidence": {
                "freezeSha256": "448e0f78f484513a8901f8045d44ad02f25aa943b3ee34c465029e2b75316aea",
                "independentReviewSha256": "668763f2fe13a04dead49c2dec5ca54ef639ff9e66a2bbb839fd729e27c9f3c3",
                "kind": "reviewed-student-print"
              }
            }
          ]
        },
        {
          "id": 32,
          "title": "הרחבת מערכת הצירים חלק 2 — יישום והעמקה — לכיתה ט׳",
          "description": "מרחקים בין נקודות, צורות במערכת הצירים וחישובי היקף ושטח. ברמת כיתה ט׳ — חזרה והעמקה לקראת התיכון.",
          "note": "דף חזרה מכיתה ז׳ לתרגול בכיתה ט׳.",
          "group": "spiral",
          "icon": "analytic",
          "noamTopicId": "G9-T30",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T30",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {},
            "sourceGrade": 7,
            "sourcePrefix": "G7-T10",
            "sourceTitle": "מערכת הצירים – יישום והעמקה"
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261122-g9-cpp-01-r1",
              "label": "הרחבת מערכת הצירים חלק 2 — יישום והעמקה — לכיתה ט׳ · תוכנית מצומצמת · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "2294bb7ab4774380bcf83cf6d41d33e9",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t32-a-e-ms-20261122-g9-cpp-01-r1",
                  "nativeExportSha256": "5f78288aed280364ab3028072b61cd53b5e41cdbfccf71c65b18754db13bfd3e",
                  "pdfSha256": "407a6a3235611539d0df7938ffe05d1bba66c2ffdb50fbf991c2713d4bf59d38",
                  "revision": 1,
                  "sourceSha256": "9c0544197ec5d06cbb9598b0049c4672a8fcb9aef6a07d59824455f4362fb965",
                  "worksheetId": "ms-g9-cpp-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "ffc9156b3d0b4ed68540d6201d0819c9",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t32-b-e-ms-20261122-g9-cpp-01-r1",
                  "nativeExportSha256": "03bac646899b8c30b93f75ee5d52ed48d6412c6af5ff378066d8e841ed0a3d41",
                  "pdfSha256": "c6ffc1b03a9511e46e15f20c62320d59c19dfc6c327bd40da8da9855a0b4ba9c",
                  "revision": 1,
                  "sourceSha256": "6c4377d9aaa7dc28d745bb2e6094380fa095eb761c7d374983e35df95bfc964a",
                  "worksheetId": "ms-g9-cpp-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "e44bc4ab1353438d83cc832b55c151c2",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t32-c-e-ms-20261122-g9-cpp-01-r1",
                  "nativeExportSha256": "2ea83af93b48fa9c0f5a93feedb5a2a252348896953e9936f6152b2ec660129e",
                  "pdfSha256": "735052e7c5d8f0c3ad1d3dd52fb01243e9fe0119b6ac09fa77813633acf22367",
                  "revision": 1,
                  "sourceSha256": "86ed2bb19a30155cb575900028b49a36e462e27f2e7a9f4bff7c9ac673ad0a19",
                  "worksheetId": "ms-g9-cpp-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T131",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "2294bb7ab4774380bcf83cf6d41d33e9",
                  "pb": "ffc9156b3d0b4ed68540d6201d0819c9",
                  "pc": "e44bc4ab1353438d83cc832b55c151c2"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 33,
          "title": "גיאומטריה חישובית — משולש",
          "description": "סכום זוויות, שטח והיקף, קטעים מיוחדים במשולש, ושילוב במערכת צירים.",
          "group": "r9sep",
          "icon": "star",
          "noamTopicId": "G9-T33",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T33",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-ctm-01-r1",
              "label": "משולשים בחישוב — תוכנית מצומצמת · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "964e80fa1694483287eab8bbf1295210",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t33-a-e-ms-20261115-ctm-01-r1",
                  "nativeExportSha256": "4278448c353636329d31fb3f702acc4128944deff5ca96164d26648e79acdafc",
                  "pdfSha256": "f2de9a2487cfe0bc877c7b1415b3b813c54d823731fbc29f7efa94fb85b5f152",
                  "revision": 1,
                  "sourceSha256": "06d350e9271175fdde8204635a65e24d389ed61be3da806cbeaeb64942f58890",
                  "worksheetId": "ms-g9-ctm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "75866ad396124dd184d4d86537811398",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t33-b-e-ms-20261115-ctm-01-r1",
                  "nativeExportSha256": "d2fb38823038b9ef4e8f93a3c57ca0ab333d65a2d60c8f8628d154c1953b486e",
                  "pdfSha256": "b78fe630a359d049f7d680984da36d18388900d66adcc10194cd2a17ce465cc5",
                  "revision": 1,
                  "sourceSha256": "a3fb5f6d79475716b81c32b7cbd4620c45bea9447a51a20aa1e35d8e89ad93dc",
                  "worksheetId": "ms-g9-ctm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "3942feef94f2483b94a16f1bb8d9ae3c",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t33-c-e-ms-20261115-ctm-01-r1",
                  "nativeExportSha256": "878cc15aead932beb320178f1824dc394f5ebe73500365e5b9b4eefaa36b9811",
                  "pdfSha256": "3dc49e2e8fdb716111dda45d4634c44e1563a0678d3f5197caee159f11c7d938",
                  "revision": 1,
                  "sourceSha256": "b7fa7fe898d3f82d2bbd32cefd77eecec744d6dfce80adfa38524e5cee306b08",
                  "worksheetId": "ms-g9-ctm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T56",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "964e80fa1694483287eab8bbf1295210",
                  "pb": "75866ad396124dd184d4d86537811398",
                  "pc": "3942feef94f2483b94a16f1bb8d9ae3c"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 34,
          "title": "פונקציה קווית",
          "description": "שיפוע כקצב שינוי, ייצוג אלגברי וגרפי, נקודה על ישר, חיתוך עם הצירים, ישרים מקבילים.",
          "group": "r9oct",
          "icon": "star",
          "noamTopicId": "G9-T34",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T34",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-lnm-01-r1",
              "label": "ט׳ מצומצמת · פונקציה קווית: שיפוע, חיתוך עם הצירים וישרים מקבילים · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ecaf240714494fa5bc15fa436626587c",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t34-a-e-ms-20261117-lnm-01-r1",
                  "nativeExportSha256": "e8a69fc605cc7ddb3b111fea43ad28368ffbd190e5ae3348e58058a56fc36f0e",
                  "pdfSha256": "a504630bd5a158269712c8a668a42cd82086f0088951553026d60ed02c393b1e",
                  "revision": 1,
                  "sourceSha256": "3465422569e0add8135d854e9098200716636c1a3698e0676231fa15a6f2303b",
                  "worksheetId": "ms-g9-lnm-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "4b80c8a6e1604a4693ec3f2ddea59a66",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t34-b-e-ms-20261117-lnm-01-r1",
                  "nativeExportSha256": "d0c2dfbdb13e047402dac34eece772ca45f61dee994cb5b4ff96e70c59ceb90b",
                  "pdfSha256": "d5afdc979c62980e3862586a2792b7964d887f790a24918109b48c6665ecbe5b",
                  "revision": 1,
                  "sourceSha256": "80f82ea7fc7aa272d5ae4c6be866d1699fee23a66da904d6450a8ea1781e5344",
                  "worksheetId": "ms-g9-lnm-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "c65d1550945c49a4acde12b8bd8a977b",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t34-c-e-ms-20261117-lnm-01-r1",
                  "nativeExportSha256": "0bded90cfa011b09ff8bf49720bbe220327f1b1bc40c9782136b32c00d3f403c",
                  "pdfSha256": "c29b179148cc21d32488ee549342aaa2d2eaf64d2a4f99b8f887a7542a320b7d",
                  "revision": 1,
                  "sourceSha256": "23005bbd9a0ad34b56e9d95563107ce2c03242be6ea26cda161b29fced61c86c",
                  "worksheetId": "ms-g9-lnm-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T64",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ecaf240714494fa5bc15fa436626587c",
                  "pb": "4b80c8a6e1604a4693ec3f2ddea59a66",
                  "pc": "c65d1550945c49a4acde12b8bd8a977b"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 35,
          "title": "משפט פיתגורס",
          "description": "חישובי צלעות, צורות מורכבות, היקפים ושטחים — כולל שורשים שאינם שלמים.",
          "group": "r9oct",
          "icon": "star",
          "noamTopicId": "G9-T35",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T35",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-pyd-01-r1",
              "label": "משפט פיתגורס בצורות מורכבות — תוכנית מצומצמת · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ec44659ece3945bc94a604f77665b05a",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t35-a-e-ms-20261117-pyd-01-r1",
                  "nativeExportSha256": "643f4d62fcf7538ee6baa0b7fb419e4065d68a85fbafb7ed4bd299e633972faa",
                  "pdfSha256": "3e915a3d928440b085a737000b84f68278549b7064fb4661644e2ab4a8819eb5",
                  "revision": 1,
                  "sourceSha256": "5392cbb31c6582f96007ad74c8f7cc299d117055a40cddb193ec219d588eed63",
                  "worksheetId": "ms-g9-pyd-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a317e2762ae4467c955c1948503e5762",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t35-b-e-ms-20261117-pyd-01-r1",
                  "nativeExportSha256": "cc8f16ff73d731b8883fd34cba90e6955928299f1e79e3fd81a691cfc03d1431",
                  "pdfSha256": "817f18bbaf419f05655cb1b584e1b7bb8a0271f9b6278dfa0ef3d8b2b8e90b8e",
                  "revision": 1,
                  "sourceSha256": "4dfda164bc60f011612fbca9553981c373b518c6f69c5a484e31d807bae073d4",
                  "worksheetId": "ms-g9-pyd-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "68b2dd7cc098442c9be31941e4b257d1",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t35-c-e-ms-20261117-pyd-01-r1",
                  "nativeExportSha256": "d435b20fc9031d84bef7ed5b3fd37a5ff97628217685bf2a0cf51c64e7fd90d2",
                  "pdfSha256": "efcf52deb1e30f420e4dcd7f4cf7e7a9f86278a07dea9733696e5e04eb78c2fb",
                  "revision": 1,
                  "sourceSha256": "66a221c7312c7d7fc1f23e426c2b51579e73d833627d3708cf0b8612af40d342",
                  "worksheetId": "ms-g9-pyd-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T69",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ec44659ece3945bc94a604f77665b05a",
                  "pb": "a317e2762ae4467c955c1948503e5762",
                  "pc": "68b2dd7cc098442c9be31941e4b257d1"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 36,
          "title": "קריאת גרפים",
          "description": "קריאת מידע מגרף — ערך התחלתי, עלייה וירידה, קטע קבוע, נקודות חיתוך. בלי נוסחאות.",
          "group": "r9sep",
          "icon": "star",
          "noamTopicId": "G9-T36",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T36",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-grd-01-r1",
              "label": "ט׳ מצומצמת · קריאת גרפים של תופעות · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "21ac94bcaf98499cb1c192a8ad2416f8",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t36-a-e-ms-20261117-grd-01-r1",
                  "nativeExportSha256": "af746219d8187cbef6dcd20a01aae6ff083912b40dd99119e5b9d51f86f61a37",
                  "pdfSha256": "6b081daf76e59e4cd638e5db7979193fdec888f93add0933ab05352308295806",
                  "revision": 1,
                  "sourceSha256": "541add5dd544be6274ee5ce54f4f07af6efa855657a3c01ab21a08d842f24c51",
                  "worksheetId": "ms-g9-grd-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "a851d59d7f4f4f36be6f3cd175007e77",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t36-b-e-ms-20261117-grd-01-r1",
                  "nativeExportSha256": "728225a9a7238398b31a7b0a25321f55337f38a88bcb83ebb88423e56ad72422",
                  "pdfSha256": "8a753ce9f12377e05af22fba91367f1eea5ac26d01c3e8cb78c5646c64f8611f",
                  "revision": 1,
                  "sourceSha256": "db354cda7c5cc8538552fc55c57cf9b1df696bb5f63e36ee3e2cb5773e29d5b2",
                  "worksheetId": "ms-g9-grd-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2cc74a5904b940e0ba9a83e786fa8a79",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t36-c-e-ms-20261117-grd-01-r1",
                  "nativeExportSha256": "4d9e7df4ba5dfacc415ee70ced6afe1f59883918d04bde8d83f15366264d36fb",
                  "pdfSha256": "cf77ca6506c38ac5861a04de604e0361b83d46324591644ae4ad79730af41113",
                  "revision": 1,
                  "sourceSha256": "ee1b1d8bd28ada7e83b24b585de61a04c0afba4df9d1003841d499b72ce9b006",
                  "worksheetId": "ms-g9-grd-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T63",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "21ac94bcaf98499cb1c192a8ad2416f8",
                  "pb": "a851d59d7f4f4f36be6f3cd175007e77",
                  "pc": "2cc74a5904b940e0ba9a83e786fa8a79"
                }
              },
              "status": "published"
            },
            {
              "editionId": "ms-20261122-g9-grd-01-r2",
              "label": "קריאת גרפים והשוואת קצבי שינוי · מהדורת תרגול נוספת · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "512d4ab86cde4583bb8473759a65de8b",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t36-a-e-ms-20261122-g9-grd-01-r2",
                  "nativeExportSha256": "13fdd2cb8357f12b82bbc545c9cded3d205f2c5d876958da436ec84566cae109",
                  "pdfSha256": "22a05bd0388c91c55cffa3b01f7a93129b75e278ee8cebf0d0e8cbca2e193229",
                  "revision": 2,
                  "sourceSha256": "1ba90c3963ea525f9845971c215d8a0e4a006a188570f18113befdf472f766d8",
                  "worksheetId": "ms-g9-grd-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "cd795b4f79b84a0fbb20a3c8e1d5ec17",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t36-b-e-ms-20261122-g9-grd-01-r2",
                  "nativeExportSha256": "c162fdd0d30bd442cfdf15dcca4e2f97829e6c1bc387561865a4fa8db9a8cae6",
                  "pdfSha256": "de76f8c865ae7399b922323a8b832a6bf02b8b1094d294e69d2a4b8b07d8e9fd",
                  "revision": 2,
                  "sourceSha256": "c2fc2cba3fb36580becd472b177c6709f9c366e04b7b654aaafff4f12e04c339",
                  "worksheetId": "ms-g9-grd-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "57a4a4a33dda49529488c9054e165027",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t36-c-e-ms-20261122-g9-grd-01-r2",
                  "nativeExportSha256": "864e34b53b80e2bf22e6647dc0cb80e80d026b6a158d869579057242fe4fa050",
                  "pdfSha256": "bd72059866100a42dede8487456fb25d6d42f41693bc1d9e03f3a3a50f062f06",
                  "revision": 2,
                  "sourceSha256": "30a2ecc140b46c2016aca3ce495ac34fbe6d42e0552977c205d7b282ec9863c3",
                  "worksheetId": "ms-g9-grd-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T63",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "512d4ab86cde4583bb8473759a65de8b",
                  "pb": "cd795b4f79b84a0fbb20a3c8e1d5ec17",
                  "pc": "57a4a4a33dda49529488c9054e165027"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 53,
          "title": "אחוזים: חלק מהשלם, הגדלה והקטנה",
          "description": "אחוזים: ערך האחוז והחלק היחסי מהשלם, מציאת השלם לפי חלק, הנחה והתייקרות, אחוז שינוי ושינויים עוקבים בבעיות מחיי היומיום. קובצי PDF בשלוש רמות.",
          "group": "r9nov",
          "icon": "star",
          "publicationMode": "pdf-only",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "51d9de626e314f26b2f6652b63424aea",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "afdc0fde19884fb99efcee39eca6758a",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "6a1f274d04494ab1ac5393811845c7ac",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 49,
          "title": "משוואות עם מכנה מספרי",
          "description": "משוואות ממעלה ראשונה עם מכנים מספריים: כפל במכנה המשותף, מונה בסוגריים, סימן חיסור לפני שבר, משוואות מיוחדות ובעיות מילוליות. קובצי PDF בשלוש רמות.",
          "group": "r9jan",
          "icon": "star",
          "publicationMode": "pdf-only",
          "levels": [
            {
              "key": "a",
              "label": "רמה א׳",
              "pdfId": "53fb5318e99546a6a6b12c06e118ba59",
              "labelSource": "default"
            },
            {
              "key": "b",
              "label": "רמה ב׳",
              "pdfId": "f5d9e89adee948768e456876b8e087cf",
              "labelSource": "default"
            },
            {
              "key": "c",
              "label": "רמת מצוינות",
              "pdfId": "038d9928b68942ca91f3a17ac6cf92b3",
              "labelSource": "default"
            }
          ],
          "routing": {
            "resolvedNoamPrefix": null,
            "aiHintShown": false,
            "usesViewer": false,
            "viewerPath": null,
            "siblingPdfQuery": {}
          }
        },
        {
          "id": 37,
          "title": "משולש ישר־זווית 30–60–90",
          "description": "דף עבודה בשלוש רמות — לפי פריסת ההוראה תשפ״ז.",
          "group": "spiral",
          "icon": "star",
          "noamTopicId": "G9-T37",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T37",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261117-r30-01-r1",
              "label": "משולש ישר־זווית 30°, 60°, 90° והמשפט ההפוך · PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "b3032891143c474684bf9dceb1c2aad2",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t37-a-e-ms-20261117-r30-01-r1",
                  "nativeExportSha256": "b89229c8e8f0d63b6d6f768cddb12ffc0a836d9496deee460eee791a4f83c67c",
                  "pdfSha256": "427a076f8b26895ce469c172895e641346d2926e551b261ec3b23b3575d89655",
                  "revision": 1,
                  "sourceSha256": "3fd0cdc72aab0d61b67474723f9bb6a60d1fa77fde42460c085a9d64caa459ba",
                  "worksheetId": "ms-g9-r30-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "8480cdc35cd442c5b5a1565fce5c708d",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t37-b-e-ms-20261117-r30-01-r1",
                  "nativeExportSha256": "506994639c65a2660180ef8ed255288ae9eb529397357bbd974b28c05f8110cb",
                  "pdfSha256": "3499319782baffccffdef12d7804bba5316ac4a1500e2308b1b578b017e5ea0d",
                  "revision": 1,
                  "sourceSha256": "a3ba800345be52a0b20b1d5488f930f649ccfaf67b6ac61ec55bc93d8f16412e",
                  "worksheetId": "ms-g9-r30-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "2a8c4de26b774d5e98f0874fbd305f5e",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t37-c-e-ms-20261117-r30-01-r1",
                  "nativeExportSha256": "d282f0a1cbbcfa0f89d8439c3f29daf24f2f8bbd5d5bcb9ed2dcc17d87d00ed2",
                  "pdfSha256": "293ca1b4db3e20fe4452c48e12d7e542bb366d5d00dbfbfe029b7b6e52c3dbfe",
                  "revision": 1,
                  "sourceSha256": "d525d727d4547afdd774e38c28fe9e5721394b53d1e674e46359c9c35a4b8e00",
                  "worksheetId": "ms-g9-r30-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T75",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "b3032891143c474684bf9dceb1c2aad2",
                  "pb": "8480cdc35cd442c5b5a1565fce5c708d",
                  "pc": "2a8c4de26b774d5e98f0874fbd305f5e"
                }
              },
              "status": "published"
            }
          ]
        },
        {
          "id": 38,
          "title": "יחסי צלעות וזוויות",
          "description": "דף עבודה בשלוש רמות — לפי פריסת ההוראה תשפ״ז.",
          "group": "spiral",
          "icon": "star",
          "noamTopicId": "G9-T38",
          "levels": [],
          "routing": {
            "resolvedNoamPrefix": "G9-T38",
            "aiHintShown": true,
            "usesViewer": true,
            "viewerPath": "worksheet-viewer-noam.html",
            "siblingPdfQuery": {}
          },
          "defaultEditionId": "legacy",
          "editions": [
            {
              "editionId": "ms-20261115-sao-01-r1",
              "label": "יחסי סדר בין צלעות וזוויות במשולש — PDF",
              "levels": [
                {
                  "key": "a",
                  "label": "רמה א׳",
                  "pdfId": "ee21342759364dfe8944372bc97c8291",
                  "labelSource": "edition",
                  "viewerLevel": "A",
                  "learningId": "g9-t38-a-e-ms-20261115-sao-01-r1",
                  "nativeExportSha256": "494ea82e05c25847e809d4315007bb1d2184aaaa4c417dbf2b0919a97ad380c5",
                  "pdfSha256": "8a2c6108f255b3a46fe5e07ea0671660e7f8cab243dc5c35bbb529c335a7bb1f",
                  "revision": 1,
                  "sourceSha256": "410c8cb0bca6184871142fde6a24e2c5ed7ac090a03b6c89a1d85fed464fdd22",
                  "worksheetId": "ms-g9-sao-01-a-r1"
                },
                {
                  "key": "b",
                  "label": "רמה ב׳",
                  "pdfId": "3f17f8456b0e4ac89302ccb4e446035b",
                  "labelSource": "edition",
                  "viewerLevel": "B",
                  "learningId": "g9-t38-b-e-ms-20261115-sao-01-r1",
                  "nativeExportSha256": "7ef0337a69948482e2683abfcf6fd7c2a76ac1ac2b90778bef2a4bea951df96a",
                  "pdfSha256": "77b7fa9d0200540b7b65dff2c613e439af93925dffd7dd65650649163dbacf83",
                  "revision": 1,
                  "sourceSha256": "cd56e5d46e1a3661fdac57c4b4f1e8c5e01b8ba81c1ef0a1336c607b9a14e7e7",
                  "worksheetId": "ms-g9-sao-01-b-r1"
                },
                {
                  "key": "c",
                  "label": "מצוינות",
                  "pdfId": "7bb642d85512403c9833f969f5a8c308",
                  "labelSource": "edition",
                  "viewerLevel": "E",
                  "learningId": "g9-t38-c-e-ms-20261115-sao-01-r1",
                  "nativeExportSha256": "985ab6ea347c9fdbdaae1f1d90f62ca892b9c5d03597e00627179dcd29b39e01",
                  "pdfSha256": "16f84551630f4426e91316bb376c6c790aef6c971a2190fa82606c73854ceb39",
                  "revision": 1,
                  "sourceSha256": "5c5f7f0ce43ddf2e93783fc1b60f5fe886c5d53080914a4d5703fe909049dde4",
                  "worksheetId": "ms-g9-sao-01-c-r1"
                }
              ],
              "publicationMode": "pdf-only",
              "routing": {
                "resolvedNoamPrefix": "G9-T74",
                "aiHintShown": false,
                "usesViewer": false,
                "viewerPath": "worksheet-viewer-noam.html",
                "siblingPdfQuery": {
                  "pa": "ee21342759364dfe8944372bc97c8291",
                  "pb": "3f17f8456b0e4ac89302ccb4e446035b",
                  "pc": "7bb642d85512403c9833f969f5a8c308"
                }
              },
              "status": "published"
            }
          ]
        }
      ]
    }
  ],
  "ramziActivation": {
    "contentReviewedHead": "4f155ebb1f1c1bf85f91dba313df1be3d1cc7217",
    "deployedCommit": "cfe85a520af1e1a0a06526438dbd33c134cc21b1",
    "finalManifestReviewReceiptSha256": "1ee0f1d9c8f002999bfa8a32e24cda80c16817d5cc362f011a4faf68943bf808",
    "finalManifestsPublished": false,
    "hintCount": 1701,
    "hintReviewSha256": "3a2438b4076088398e0fb5b167051eb1d57b7a2c1911fcca427abcc35348bd50",
    "itemCount": 567,
    "learningWorksheetsReceiptSha256": "ff20a043c0977832bdf45054f08cf0d9b3f18cdc9a158282a5dfc2d82fd341c5",
    "payloadSha256": "18556e703b4af97a75e5f27eab32336b6e55290fb0ae8077fd0e2b2a89ff3b22",
    "publicationReceiptSha256": "27a72ef854ccba9347d8477eb4aac8d2576ccb5200c7a1525be80d0a7eed0c3f",
    "releaseReceiptSha256": "6505e2f754bcf1421b8adbef47acb9e6dcbadef87c802ad8030ea80d93b03698",
    "schema": "noam-first567-activation-ready/v1",
    "status": "ready_for_activation",
    "units": [
      {
        "canonicalSourceSha256": "ef68dcbe5e7eb517780500aa74ef15ab5e98b10da999644eadf6d6af47a3ad30",
        "editionId": "ms-20261113-trn-r1",
        "hintCount": 159,
        "itemCount": 53,
        "level": "a",
        "manifestSha256": "904c7e12bcdffee45f6926cd7dd9900dd80e44495e2a7dd2b2a510d8933fa97d",
        "nativeExportSha256": "6d0140f355dec8d52508a5fc6a29244b74966a65868d66a79368d6835b8d5770",
        "pdfId": "d78a4f9509dd4f61b6910f6ed05f8a49",
        "pdfSha256": "c77a43f81c6fe47ba76dfa33d3abf2dec609f32ab870066a5afd1fcf3d9edc20",
        "prefix": "G7-T86",
        "revision": 1,
        "sourceNativeExportSha256": "f9d0364e1069c086de35fbea075def1baac650686f3b67d4de1e8daa9038fd7b",
        "worksheetId": "ms-g7-trn-01-a-r1"
      },
      {
        "canonicalSourceSha256": "27d39c85fbc3bf3ba73d385a271132f6f8f180afcd8d0dadba7ccdeb73483ad9",
        "editionId": "ms-20261113-trn-r1",
        "hintCount": 171,
        "itemCount": 57,
        "level": "b",
        "manifestSha256": "71277396c904d321cf9c010da330e4bb19b6ffdc177d0cf11c908042cc0eb8a1",
        "nativeExportSha256": "a5ffb15c66e0c49f9a7319c267179b33c5b0e9cf4bcdd6645f14badadd25b76d",
        "pdfId": "ae405a96035b40188cafa046d2796cb5",
        "pdfSha256": "aa949b0a983eeb27a4ceff136a7742d1cc7acfdb8607638d4d995d8e3eb1374c",
        "prefix": "G7-T86",
        "revision": 1,
        "sourceNativeExportSha256": "d2b157c9c72d42f989ecc71be111743f5eac32b93081a27b13cbf9d5a71ea4a0",
        "worksheetId": "ms-g7-trn-01-b-r1"
      },
      {
        "canonicalSourceSha256": "b7714857369b9665fd00ed02653c47164427f98bc581483dfea92f0417b1ca2c",
        "editionId": "ms-20261113-trn-r1",
        "hintCount": 174,
        "itemCount": 58,
        "level": "c",
        "manifestSha256": "c480373f32a1ffbfac59ea5ae8b2bfa204f8e1fc50be38419c79e4a593e74918",
        "nativeExportSha256": "b62d53a288c102e76ce8a425ecd1cf04959a9fad547583422c1819719dc391c0",
        "pdfId": "6322003fe1264207a32e58f7ea094125",
        "pdfSha256": "43adc3be6a9c4c89671189dac8c14979f8e716e48b219f87c19a49b94f4abfdc",
        "prefix": "G7-T86",
        "revision": 1,
        "sourceNativeExportSha256": "ab46b97bdaf090fddd2be314c902f5a27199624a3453cceca573897a90d7b637",
        "worksheetId": "ms-g7-trn-01-c-r1"
      },
      {
        "canonicalSourceSha256": "6fb2c737d16dd853410df82768ea7171c56615dff0689b886d300706be707b01",
        "editionId": "ms-20261113-cyl-r1",
        "hintCount": 156,
        "itemCount": 52,
        "level": "a",
        "manifestSha256": "859ec5cd2d432e90c330ae29eaa4d90cd50c82074e9341d7843014527b4025d8",
        "nativeExportSha256": "92086004d8949ee0688d664b9b40c68a59881c9a1626fb1d9d0f82662843ed3c",
        "pdfId": "70b137d10a3241178ca02d6c9f369742",
        "pdfSha256": "553c909e73e620de5062751c6a7bc4190a4d84ce2a86bc5e748c41571aab66b2",
        "prefix": "G8-T84",
        "revision": 1,
        "sourceNativeExportSha256": "92086004d8949ee0688d664b9b40c68a59881c9a1626fb1d9d0f82662843ed3c",
        "worksheetId": "ms-g8-cyl-01-a-r1"
      },
      {
        "canonicalSourceSha256": "deca2d9e2087b3cb5ca6eded7044d22b890eff2af997b284b9f480c6183d54d9",
        "editionId": "ms-20261113-cyl-r1",
        "hintCount": 162,
        "itemCount": 54,
        "level": "b",
        "manifestSha256": "7e0206032ca48b21c25c01277e618fe5421f0bfc15cc70d88b93e0816ae1c06f",
        "nativeExportSha256": "89e7d569c9418efd62ba6fdee28b0aba4be3f0fcb019c25dda321ddf47b4bcdc",
        "pdfId": "bf67b5305ff84bb7821cf1385c950911",
        "pdfSha256": "e188f7ca77956ebd418b3fb4d2eed1930e6f04757e090b2511ca5fe8efcfef56",
        "prefix": "G8-T84",
        "revision": 1,
        "sourceNativeExportSha256": "89e7d569c9418efd62ba6fdee28b0aba4be3f0fcb019c25dda321ddf47b4bcdc",
        "worksheetId": "ms-g8-cyl-01-b-r1"
      },
      {
        "canonicalSourceSha256": "3904925f8a1c591b3f7fe2e3b9c5f792c83e022fd430b770f18fa422a04d18f9",
        "editionId": "ms-20261113-cyl-r1",
        "hintCount": 183,
        "itemCount": 61,
        "level": "c",
        "manifestSha256": "67d6a962ee1e672363f856524ba7f82b6897a5ac90b12e0a183d095dd44ba2ce",
        "nativeExportSha256": "c18d2637caf8045f33ca26054c234ca1310f24fc2e89f0d17904f3ddf6c9ec4d",
        "pdfId": "98de3d9eed564ebdaea91266b3b84cca",
        "pdfSha256": "36bc7f2f00389cf11f718ff764a69d01164f277a58c915b7c1733dee2379c68b",
        "prefix": "G8-T84",
        "revision": 1,
        "sourceNativeExportSha256": "c18d2637caf8045f33ca26054c234ca1310f24fc2e89f0d17904f3ddf6c9ec4d",
        "worksheetId": "ms-g8-cyl-01-c-r1"
      },
      {
        "canonicalSourceSha256": "6ec9f9e6cc75bf00569b5b95e8f93d460f2a6bf3090e093bf50feab492d3acc0",
        "editionId": "ms-20261113-con-r1",
        "hintCount": 96,
        "itemCount": 32,
        "level": "a",
        "manifestSha256": "f2acd2c027f6308a914f683b65263bbbbb42ef3751926ab76a973859e35144c9",
        "nativeExportSha256": "c47d1cbee65cdfcfe3f25147d0b45cb396e09b27dad934338476947a4a74e38e",
        "pdfId": "40a31c3a95dc42ccb6e5bee798964482",
        "pdfSha256": "6e24115eebe1f77bc8290bdbebc2499bf3dc618603c68d28ce96aa9e419d5f72",
        "prefix": "G8-T87",
        "revision": 1,
        "sourceNativeExportSha256": "c47d1cbee65cdfcfe3f25147d0b45cb396e09b27dad934338476947a4a74e38e",
        "worksheetId": "ms-g8-con-01-a-r1"
      },
      {
        "canonicalSourceSha256": "1a07cd20f3abb693a762711ec3a8e2211ff8a70cfb4d6f02f744e83fc3c2e23b",
        "editionId": "ms-20261113-con-r1",
        "hintCount": 96,
        "itemCount": 32,
        "level": "b",
        "manifestSha256": "7585d2ca8d271577e423daea80b1c7ff57c414606f54e4ed59d3d3aa08c64581",
        "nativeExportSha256": "dfa33744e8032f5b132b33a41de6d33dcdb34ac93f3265f7070cef5be13189ac",
        "pdfId": "6f8b8cb06307457d8441232220d39e82",
        "pdfSha256": "e014386cb6b7867e4fdcd3ea3b284c24e0b49d28b7bbb30ceff3f76f631a159a",
        "prefix": "G8-T87",
        "revision": 1,
        "sourceNativeExportSha256": "dfa33744e8032f5b132b33a41de6d33dcdb34ac93f3265f7070cef5be13189ac",
        "worksheetId": "ms-g8-con-01-b-r1"
      },
      {
        "canonicalSourceSha256": "d49ece18033ee21c2b167fd48c200755b0d96405e7445b92dc75f508e8c9d4b0",
        "editionId": "ms-20261113-con-r1",
        "hintCount": 96,
        "itemCount": 32,
        "level": "c",
        "manifestSha256": "52aa255c9afb5ab63bc95922af4be4eafe6374fc9ea336af637dab4f220a2919",
        "nativeExportSha256": "75594e72abe8152cf2c82d6bc2d6028b3660a8ae9cbdc9107a7c8c744f49d72e",
        "pdfId": "1cc31e126fe547d79d900ca9cc2cfe3a",
        "pdfSha256": "9bcf7d2f94c22a2aac67af91882e47fa60f921700e6a3c9ebbdfebc5b62cea77",
        "prefix": "G8-T87",
        "revision": 1,
        "sourceNativeExportSha256": "75594e72abe8152cf2c82d6bc2d6028b3660a8ae9cbdc9107a7c8c744f49d72e",
        "worksheetId": "ms-g8-con-01-c-r1"
      },
      {
        "canonicalSourceSha256": "44fc60256987ef804563f84cd7032d69cd9a904702b3069555f3e6a9a8f55afb",
        "editionId": "ms-20261113-par-r1",
        "hintCount": 138,
        "itemCount": 46,
        "level": "a",
        "manifestSha256": "48d05ef6d2fec377525e20ad96edb546c1bdbe1340b9dcf0c7004e4746282280",
        "nativeExportSha256": "257aa507083772550d4802d7979fac7497cdb2b138ac0aaa0858b85f0ff7aa0d",
        "pdfId": "a6a84c2e19124d8eb16e0c4dc8eb01d4",
        "pdfSha256": "29ab6a72af7ecf32a4eff9be60d02c290ff5a8ad2df694dcbc7249ad4dc9b7de",
        "prefix": "G9-T85",
        "revision": 1,
        "sourceNativeExportSha256": "e59c88ead7045b5a57dcaacab460e04a561eae714c3441a1d6d1a26a0fa8d6b9",
        "worksheetId": "ms-g9-par-01-a-r1"
      },
      {
        "canonicalSourceSha256": "2e5a59f271949168070162bc1aa4aa29ac195e2fc5031e027efeacc1199209c9",
        "editionId": "ms-20261113-par-r1",
        "hintCount": 132,
        "itemCount": 44,
        "level": "b",
        "manifestSha256": "80a9a61070f8d184202d2f82459667296f49adb3b0a7ab482893e791c3c6e1ce",
        "nativeExportSha256": "ffb911d66a2ac3fba7c83b0efc20131d0e3d6da84a8aff52b3471d88e0111df0",
        "pdfId": "2560b554a1184197be749aef6655bb1e",
        "pdfSha256": "f9ffb366b5379c432f23b5ffa9d7fce2e680123fdae09d8a96d693cbf6ecf2ac",
        "prefix": "G9-T85",
        "revision": 1,
        "sourceNativeExportSha256": "15b95940e48e48388f82b663f16378a74f6328b5e415ca2089f16ba7b89d0ed2",
        "worksheetId": "ms-g9-par-01-b-r1"
      },
      {
        "canonicalSourceSha256": "c08966a26378c3b8351ad95ec49ab8a048f85ac5dcddb4fb3d4683d36b888926",
        "editionId": "ms-20261113-par-r1",
        "hintCount": 138,
        "itemCount": 46,
        "level": "c",
        "manifestSha256": "4ec21b8c0f9e011b60c3ac68aca665a1a46b9eecde69bab65a0a67b34e1343f9",
        "nativeExportSha256": "523150bc775cac5bb58487c94fa5c1e83416f7c87a2d09e99f4d1513f9148a62",
        "pdfId": "fa4d110e7808468491c54abb6af38be2",
        "pdfSha256": "697075480ed7ea106610ba624f584ad53f0803a1e7f9272e1c22455322f2a94b",
        "prefix": "G9-T85",
        "revision": 1,
        "sourceNativeExportSha256": "523150bc775cac5bb58487c94fa5c1e83416f7c87a2d09e99f4d1513f9148a62",
        "worksheetId": "ms-g9-par-01-c-r1"
      }
    ],
    "verifiedDbReadbackReceiptSha256": "bd2f58db3ad0afd5a29291d7a74cc27597be84b403f9183c60202c5b577aff85"
  },
  "ramziHintCorrection": {
    "readback": {
      "after": {
        "learningRowsSha256": "0a075a04d8acbf67e7b2d26c9ad5d71089939bc98ef19f545b16ae2d32d79d41",
        "legacyRowsSha256": "37dbedff9816a741081f34585f9d99f2502a836ba51fc6580578b5423a8e4f8e",
        "unchangedRowsSha256": "34f250ecbdbf10bea05394cba79780dd1f83456ddbc695dd743f10e4e5c9f61b"
      },
      "authorId": "antigravity-flash",
      "baselineDbReadbackReceiptSha256": "bd2f58db3ad0afd5a29291d7a74cc27597be84b403f9183c60202c5b577aff85",
      "baselinePayloadSha256": "18556e703b4af97a75e5f27eab32336b6e55290fb0ae8077fd0e2b2a89ff3b22",
      "baselineReadySha256": "bb9561f9b878f7ddf8c95b64785ba0a2426e53aba531f519b75b2c2809aafc5d",
      "before": {
        "learningRowsSha256": "0a075a04d8acbf67e7b2d26c9ad5d71089939bc98ef19f545b16ae2d32d79d41",
        "legacyRowsSha256": "37dbedff9816a741081f34585f9d99f2502a836ba51fc6580578b5423a8e4f8e",
        "unchangedRowsSha256": "34f250ecbdbf10bea05394cba79780dd1f83456ddbc695dd743f10e4e5c9f61b"
      },
      "beforeSnapshotSha256": "54e03d2cced524d1fc50126c624dcc395239541bb5d1a1eeae589aaa06e53ab1",
      "correctedCsvSha256": "161a1f971deb0b6a75697d1a9abb4f4f0145c36cd0ecb1cdc272a3ba231363ca",
      "correctionPayloadSha256": "50d3a0133e94938c5b055d85fd3787fb26ca5b927c10f4a80b5f25a80167591b",
      "counts": {
        "correctedHints": 45,
        "correctedRows": 15,
        "first567Rows": 567,
        "learningRows": 968,
        "legacyRows": 31761,
        "unchangedRows": 552
      },
      "effectivePayloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
      "hintCount": 45,
      "observedAt": "2026-11-16T15:43:13.045Z",
      "reviewerId": "codex-root",
      "rootAcceptanceSha256": "e2f3b99244496aaea513bf558d9d3763e6ced5f335daaabf90c1a670818a78a2",
      "rowCount": 15,
      "rowScopeSha256": "c0374126e3b7b1cfb086ee84e38536dc9c0e3928b733c37dc3b1961c6b23b47f",
      "schema": "noam-first567-hint-correction-db-readback/v2",
      "semanticReviewSha256": "d4d24d5b351acaac3107cdfd2371823e4134542ab60cf482a37769e7d50ccde1",
      "sourceReceiptSha256": "0b8ebd7a0e2a1c868cd47e198240b667816e1f5b5d5aaa9195f838f85e0c35da",
      "status": "verified_exact_readback"
    },
    "record": {
      "authorId": "antigravity-flash",
      "baselineDbReadbackReceiptSha256": "bd2f58db3ad0afd5a29291d7a74cc27597be84b403f9183c60202c5b577aff85",
      "baselinePayloadSha256": "18556e703b4af97a75e5f27eab32336b6e55290fb0ae8077fd0e2b2a89ff3b22",
      "baselineReadySha256": "bb9561f9b878f7ddf8c95b64785ba0a2426e53aba531f519b75b2c2809aafc5d",
      "beforeSnapshotSha256": "54e03d2cced524d1fc50126c624dcc395239541bb5d1a1eeae589aaa06e53ab1",
      "correctedCsvSha256": "161a1f971deb0b6a75697d1a9abb4f4f0145c36cd0ecb1cdc272a3ba231363ca",
      "correctionPayloadSha256": "50d3a0133e94938c5b055d85fd3787fb26ca5b927c10f4a80b5f25a80167591b",
      "effectivePayloadSha256": "1a90e0be1dc8dced441ff37415de84ebab7f72c964cd633fb4d937ffccfbefee",
      "hintCount": 45,
      "readbackReceiptSha256": "01e60d4e1c477c53685bc95ec6e35bbd03520bdc59dce6f7e186e2f395188cf6",
      "reviewerId": "codex-root",
      "rootAcceptanceSha256": "e2f3b99244496aaea513bf558d9d3763e6ced5f335daaabf90c1a670818a78a2",
      "rowCount": 15,
      "rowScopeSha256": "c0374126e3b7b1cfb086ee84e38536dc9c0e3928b733c37dc3b1961c6b23b47f",
      "schema": "noam-first567-hint-correction/v2",
      "semanticReviewSha256": "d4d24d5b351acaac3107cdfd2371823e4134542ab60cf482a37769e7d50ccde1",
      "status": "applied_verified"
    }
  },
  "reviewedRamziActivations": {
    "batches": [
      {
        "evidenceSha256": "135a5ab33d423f9b5194486dc0fa95a8157fdb11a63a9a473b551a756b65f5fe",
        "readbackReceiptSha256": "114f75357421ef26bded825ba8cf89993ed9fba2cdc143732d93b171118b618d",
        "scopeId": "ms-20261115-rat-01-r1",
        "scopeSha256": "18d244ff49c27f5a53fda3f209bf92faaa74148834c115e992d706ff3a144dd0"
      },
      {
        "evidenceSha256": "10949648d5da36ec37f69ccd2fdb5af4b40ef6535b3739957ef7a69466f2e5ad",
        "readbackReceiptSha256": "05623df8e674c4555cc1cda080c47c83969d8e6c1393be77c8b03b8f738aad2b",
        "scopeId": "ms-20261115-frq-01-r1",
        "scopeSha256": "8ea0c61c47a7848b7d17a38ffe214d89ca10e228ebb6b6e444dc1df77cf182cf"
      },
      {
        "evidenceSha256": "e939d544c8aaf1e797fc1702d20191408da400d46cd4d9824149402719b45800",
        "readbackReceiptSha256": "142a662d5f6a6d3733e1c00fdbc0b4d37973b8e2a50a080a6ba8756d96182bbc",
        "scopeId": "ms-20261115-sgn-01-r1",
        "scopeSha256": "2f900d1b6934235d75fabdfccbb40c2c1f9958fd97dee15144e62a50fa7c2b50"
      },
      {
        "evidenceSha256": "06cf8329c772e168df0f12463f04625a16b86a5e93c53a1b59e456a9c5021ed1",
        "readbackReceiptSha256": "d76b79edcd0b62fdf1ef918550a0dfb564c1cffa02607292299243dc1f5124e0",
        "scopeId": "ms-20261115-alg-01-r1",
        "scopeSha256": "dbd71dae7b538fa217a49685f34b4efd0be02639cd923012978324953ad2c840"
      },
      {
        "evidenceSha256": "8099bd8ef5c3c042b4b8c3a786316813c49cb26b516a7ffee802749b6b42201b",
        "readbackReceiptSha256": "3eabd28f8af741cdff63ae3402bf46f9ec4d0bd2ef8d8b617488f219972f6d3d",
        "scopeId": "ms-20261115-eqn-01-r1",
        "scopeSha256": "eef09e681e9ce2bf009fbeba93b3629c1749cd3fd805dcdfe8e86a73bc4512eb"
      },
      {
        "evidenceSha256": "64a8c0cbd75110009156177c752584c73e990eb26441ad9a8f8ba3b2b1db0e1a",
        "readbackReceiptSha256": "c835328e0771262f0e5dd79ad9f14619230e60779dd34a49cf094522a4fc2039",
        "scopeId": "ms-20261115-prb-01-r1",
        "scopeSha256": "d570b1da51eb442df240274ba356b272a303f3a51cc600fd2eb9ea147de6661c"
      },
      {
        "evidenceSha256": "b50171e25eab730a663078a83fbbfb32996efe08720d2127ba44299410fced6e",
        "readbackReceiptSha256": "1b83ed340beb4f6a7285e0cb4f34b0df12682808b9fdefe24507eeb2ca74684f",
        "scopeId": "ms-20261115-grw-01-r1",
        "scopeSha256": "e09a4a348f5301b084d9d29c632943e17dae27745aba61390267fccc9f3e5125"
      },
      {
        "evidenceSha256": "0ae38c5abd71512d6fa980af4c42a728144886590b681862d22709ea38a66e69",
        "readbackReceiptSha256": "8f09034ac41597269f259bfcc4093ac545aace664070376ee592982d5b4bcc0e",
        "scopeId": "ms-20261115-ext-01-r1",
        "scopeSha256": "4164362c055f57ed906965ff1e267b8ee1aa7090dc0bfcee65fe3904a11bac9f"
      },
      {
        "evidenceSha256": "1896042035f8a94d9253c85f11801a3eca191fe5e6250986cb7b3abc9067d41e",
        "readbackReceiptSha256": "420edcde7eee75c18807e6524f2421f4a7812ac4403be5fcbba3e76bc6ea60ec",
        "scopeId": "ms-20261115-sml-01-r1",
        "scopeSha256": "d23830f3241af08426fcbca5b3a09be17bcb7a74e4b427e5009406b66baceb04"
      },
      {
        "evidenceSha256": "863d9c56ea49ab681d667c53764215d0761a3ba334e90ac782f76362b4ef0a34",
        "readbackReceiptSha256": "d9701384069eb511d8045f42246304870b1149fbbdc5a28d6b5d4c2efe07c702",
        "scopeId": "ms-20261115-afr-01-r1",
        "scopeSha256": "8067515c983ad3d8b1f076dc2914096461efda745717d41f0839e3bc46dc1407"
      },
      {
        "evidenceSha256": "1e1f70e9fcd6dadf19d88b799879215faa780a921f7235f24f83d9f4925e7517",
        "readbackReceiptSha256": "e311648ffcbfc2e277a14356413c383e0be19cab9e06b500ea9b2dd67211931c",
        "scopeId": "ms-20261115-fac-01-r1",
        "scopeSha256": "d8a67bd9dbe0320e9a1969552978d6ca3c903e43d35cc7957b62b1d1d895d169"
      },
      {
        "evidenceSha256": "e5e54f23c51ead7e94eed7ea4e83c01afbe5428ad8c92f3e65df0bfd1406ae34",
        "readbackReceiptSha256": "3e27d1d37dad2a45ef16376ae3eea51bee14e9bc253df5a63d34a42a28b1ab01",
        "scopeId": "ms-20261113-par-02-r1",
        "scopeSha256": "1eea3028df288028e5e404df7e2db17998686a6a6191d1256eba6b7e2f4fda2d"
      },
      {
        "evidenceSha256": "d68b06a7cb8b5930e7d74604bf776224975371fc1cf50f65c6fd9696e2d6a2f5",
        "readbackReceiptSha256": "68f65c671c031d67886afff13b8d2c45642312da27ab6ee41f471d77c45fe229",
        "scopeId": "ms-20261113-par-03-r1",
        "scopeSha256": "3464e824c4ed8fbcd1302b1824acab2eb05edb733b056c674f4cdb9b46abbe79"
      },
      {
        "evidenceSha256": "0706a1d5829f98f286594f1c171617614345a3f0c550a3a33000fc8ad34e2ac9",
        "readbackReceiptSha256": "447ae20232d4b7a700a4be4a1aabe217ca41ffb3ed55e667e7258fe6f09a627d",
        "scopeId": "ms-20261113-par-04-r1",
        "scopeSha256": "3278891af3a0da66979085868c037d373e3779448f13f7ed4c1ccdb38e1af75a"
      }
    ],
    "schema": "noam-reviewed-additional-ready/v1"
  }
};
