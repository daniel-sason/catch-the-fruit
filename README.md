# תפוס את הפירות (Catch the Fruit)

משחק דפדפן קצר: פירות נופלים מלמעלה, ואתם מזיזים סל כדי לתפוס אותם. התוצאות נשמרות בלוח מובילים משותף.

**לשחק עכשיו:** https://catch-the-fruit-32182.web.app

המשחק נבנה כמטלה בקורס, עם Claude Code ו-Firebase. מסמך הדרישות המלא נמצא בקובץ [PRD.md](PRD.md).

## איך משחקים

- **מטרה:** לתפוס כמה שיותר פירות בסל.
- **ניקוד:** פרי רגיל שווה נקודה אחת, ופרי זהב נדיר שווה 5 נקודות.
- **חיים:** יש 3 חיים. כל פרי שנופל לרצפה מוריד חיים אחד.
- **פצצה:** תפיסת פצצה מסיימת את המשחק מיד. פצצה שנופלת לרצפה לא מזיקה.
- **קושי:** כל 15 שניות עולים רמה, והפירות נופלים מהר יותר.
- **שליטה:** עכבר, גרירת אצבע בטלפון, או החצים במקלדת (וגם A ו-D).
- **קיצורים:** המקש P או Esc להשהיה, המקש M להשתקה. המשחק מושהה לבד כשעוברים לטאב אחר.

## מה יש בפרויקט

- **מסכים:** מסך פתיחה עם הוראות, משחק, השהיה, מסך סיום ולוח מובילים.
- **כניסה עם כינוי בלבד:** הזדהות אנונימית של Firebase. לא נאסף שום מידע אישי מלבד הכינוי.
- **לוח מובילים משותף:** השיא האישי של כל שחקן נשמר ב-Cloud Firestore, והלוח מציג את עשרת הראשונים.
- **מחשב וטלפון:** הגדלים והמהירויות יחסיים לגודל המסך.
- **עיצוב:** כהה, נקי ומינימליסטי. הפירות מצוירים כצורות ב-Canvas, והצלילים נוצרים בדפדפן בלי קבצי שמע.
- **בלי שרת, המשחק עדיין עובד:** אפשר לשחק גם כשאין חיבור, ורק השמירה לא תתבצע.

## מבנה הקבצים

```
public/                  the game (static files only)
  index.html             all screens
  css/style.css          design, RTL, mobile
  js/main.js             entry point, wiring
  js/game.js             game loop, rules (RULES), drawing
  js/input.js            mouse, touch, keyboard
  js/audio.js            Web Audio sound effects, mute
  js/ui.js               screens, HUD, leaderboard
  js/firebase.js         anonymous auth, scores, leaderboard
firestore.rules          Firestore security rules
firebase.json            Hosting + rules config
.firebaserc              Firebase project id
.github/workflows/       deploy to Firebase Hosting
PRD.md                   product requirements
CLAUDE.md                project guidelines for Claude Code
```

## הגדרה ופרסום (בדפדפן בלבד, בלי התקנות)

האתר מתפרסם אוטומטית ל-Firebase Hosting בכל push לענף `main`, דרך GitHub Actions. ההגדרה הבאה נעשית פעם אחת. שמות התפריטים מופיעים באנגלית, כמו בממשק.

### שלב א': מפתח לפרסום (service account)

1. נכנסים ל-Google Cloud Console בכתובת `console.cloud.google.com` ובוחרים את הפרויקט `catch-the-fruit-32182`.
2. עוברים ל-`IAM & Admin → Service Accounts → Create service account`. שם מוצע: `github-deployer`.
3. נותנים לחשבון את התפקידים **Firebase Hosting Admin** ו-**API Keys Viewer**. אם הפרסום נכשל בגלל הרשאות, מוסיפים גם **Firebase Authentication Admin** ו-**Cloud Run Viewer**.
4. בחשבון שנוצר נכנסים ל-`Keys → Add key → Create new key → JSON`. קובץ המפתח יורד לדפדפן.

### שלב ב': שמירת המפתח כסוד ב-GitHub

1. במאגר ב-GitHub נכנסים ל-`Settings → Secrets and variables → Actions → New repository secret`.
2. בשדה השם כותבים `FIREBASE_SERVICE_ACCOUNT`, ובשדה הערך מדביקים את כל התוכן של קובץ ה-JSON.
3. **מוחקים מיד את קובץ ה-JSON מהמחשב.** אסור להעלות אותו למאגר, כי המאגר ציבורי.

### שלב ג': כללי האבטחה של Firestore

1. פותחים את הקובץ [firestore.rules](firestore.rules) במאגר ומעתיקים את כל התוכן.
2. בקונסולה של Firebase נכנסים ל-`Firestore Database → Rules`, מדביקים במקום התוכן הקיים ולוחצים **Publish**.
3. חוזרים על השלב הזה בכל פעם שהקובץ משתנה.

**חשוב:** בלי השלב הזה, לוח המובילים לא יעבוד אם מסד הנתונים נוצר במצב "production" (שחוסם הכול), או שיהיה פתוח לכולם אם הוא נוצר במצב "test".

### שלב ד': פרסום

1. ממזגים את השינויים לענף `main`, למשל דרך Pull Request בממשק של GitHub.
2. בלשונית **Actions** במאגר מחכים שהריצה "Deploy to Firebase Hosting" תסתיים בהצלחה (וי ירוק).
3. נכנסים לאתר: https://catch-the-fruit-32182.web.app

אפשר גם להריץ פרסום ידנית: `Actions → Deploy to Firebase Hosting → Run workflow`, על הענף `main`.

## אבטחה ופרטיות

- **מה נשמר:** כינוי, שיא וזמן עדכון, במסמך אחד לכל שחקן. שום מידע אישי אחר.
- **מי יכול לכתוב:** כל שחקן יכול לכתוב רק למסמך של עצמו, ורק ניקוד גבוה מהשיא הקודם. מחיקה אסורה.
- **מה הכללים בודקים:** כינוי באורך 2–16 תווים, ניקוד שלם בין 0 ל-100,000, ושום שדה מעבר לשלושת השדות המותרים.
- **סודות:** מפתח הפרסום נשמר רק ב-GitHub Secrets. בכל push רצה בדיקה שנכשלת אם נכנס למאגר קובץ service account.
- **האובייקט `firebaseConfig` בקוד:** זה מזהה ציבורי של אפליקציית Web, ולא סוד. ההגנה על הנתונים היא כללי Firestore. אפשר להגביל את המפתח לכתובות האתר ב-`APIs & Services → Credentials` ב-Google Cloud Console.
- **מגבלה ידועה:** הניקוד מחושב בדפדפן, ולכן שחקן מתוחכם יכול לזייף אותו. בלי שרת אי אפשר למנוע זאת לגמרי. הכללים רק מגבילים את הנזק.

## בדיקות

הבדיקות רצו בסביבת הענן של Claude Code, מול emulators מקומיים של Firebase, ולא מול לוח המובילים האמיתי:

- **כללי האבטחה:** 23 בדיקות (בעלות על המסמך, שדות, טווחים, עדכון רק לשיא גבוה יותר, מחיקה, שאילתות).
- **המשחק בדפדפן:** 39 בדיקות אוטומטיות עם Playwright, במחשב ובטלפון (iPhone 13): שליטה, ניקוד, חיים, פצצה, קושי, השהיה, השתקה, שמירה, לוח מובילים, כינוי עם HTML ומצב בלי חיבור.

פרטים על הרצת הבדיקות נמצאים בקובץ [CLAUDE.md](CLAUDE.md).
