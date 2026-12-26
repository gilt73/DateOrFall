# שחרור גרסה

GitHub Pages מפרסם ישירות מ-`main`: **מיזוג ל-`main` הוא שחרור.** לכל push, מיזוג או פרסום צריך אישור מפורש של הבעלים (כלל 1 ב-TEAM.md).

## לפני
1. `git fetch`, ולוודא שהענף מעודכן מול `origin/main` (דף הניהול מפרסם תוכן ישירות ל-`main`). אם `main` התקדם, למזג אותו לענף.
2. להעלות גרסה:
   `powershell.exe -NoProfile -ExecutionPolicy Bypass -File increment_version.ps1`
   (אם הגרסה בענף כבר הועלתה ולא שוחררה, לדלג.)
3. להוסיף רשומה ל-`CHANGELOG.md`: תאריך, לשחקנים, בפנים, בדיקות ותוצאה, מה לא נבדק.
4. `node tools/check.js` – הכול חייב לעבור.
5. ריצה בדפדפן מול שרת מקומי (`python -m http.server 8000`), ב-390x844 וב-360x640:
   - דף הבית נטען, מספר הגרסה נכון, אין שגיאות בקונסולה.
   - בכל אחת משלוש הרמות: כל חמשת המשחקים נפתחים ומציגים תוכן מהרמה.
   - כפתור הבית חוזר לדף הבית, ואין גלילה לרוחב.
   - `admin.html` נטען בלי שגיאות.

## שחרור
6. קומיט, `git push`, פתיחת PR עם רשימת השינויים והבדיקות, ומיזוג:
   `gh pr create --base main` ואחר כך `gh pr merge --merge`

## אחרי
7. לחכות לסיום הפרסום (עד כעשר דקות בגלל מטמון), ולהשוות את הקבצים החיים למאגר, עם מחרוזת שאילתה:

   ```bash
   git fetch origin
   for f in index.html admin.html gamecontent.json; do
     curl -fsS "https://gilt73.github.io/DateOrFall/$f?t=$(date +%s)" | diff -q - <(git show origin/main:$f) && echo "OK $f"
   done
   ```
8. לפתוח את האתר החי ולוודא את מספר הגרסה.
9. לעדכן ביומן הגרסאות את תאריך השחרור ותוצאת ההשוואה, ולדווח. העדכון הזה נדחף לענף ונכנס ל-`main` עם השחרור הבא.

## חזרה לאחור
אם גרסה שבורה באוויר, מבטלים את קומיט המיזוג (לא מוחקים היסטוריה):

```bash
git switch -c rollback origin/main
git revert -m 1 <merge-commit>
git push -u origin rollback
gh pr create --base main --fill && gh pr merge --merge
```

אחר כך חוזרים על שלבים 7–8. שינוי תוכן מדף הניהול שנעשה אחרי השחרור נשאר, כל עוד אין התנגשות.
