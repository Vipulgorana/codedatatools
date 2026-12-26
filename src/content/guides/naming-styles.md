---
title: 'camelCase or snake_case? Where the choice matters'
description: Which naming style each language expects, and the places where a capital letter gets lost, such as PostgreSQL columns, data attributes and Go structs.
topic: code
datePublished: 2026-12-24
dateModified: 2026-12-24
status: published
review:
  status: approved
  reviewer: Standing permission, text not read by the founder yet
  date: 2026-12-24
relatedToolIds: [case-converter, json-to-typescript]
---

Inside one language, use the style that the language uses. Neither camelCase nor snake_case is better, and a project that mixes them is harder to search than either. The choice starts to matter when a name moves from one system to another, because some of them drop capital letters without telling you.

Do you have a list of names to change? The [Case Converter](/case-converter) takes one per line and writes them all in the style you pick.

## What each language expects

| Where | Usual name |
| --- | --- |
| JavaScript, Java, Swift | `orderTotal` (camelCase) |
| Python, Ruby, Rust | `order_total` (snake_case) |
| Go | `OrderTotal` if other packages may use it, or else `orderTotal` |
| C# methods and properties | `OrderTotal` (PascalCase) |
| Classes and types, nearly everywhere | `OrderLine` (PascalCase) |
| Environment variables | `ORDER_TOTAL` (CONSTANT_CASE) |
| CSS classes, URLs, npm packages | `order-total` (kebab-case) |

In Go the first letter is a rule of the language and not a habit. A field that starts with a small letter is private to its package, so it is missing from the JSON that `encoding/json` writes.

## PostgreSQL makes names lowercase

We created this table in PostgreSQL:

```sql
CREATE TABLE orders (orderId int, "customerId" int);
```

The columns are now called `orderid` and `customerId`. PostgreSQL turns every name without quotes into small letters and keeps names in quotes as they are. This leads to an error that looks impossible:

```text
SELECT customerId FROM orders;
ERROR:  column "customerid" does not exist
HINT:  Perhaps you meant to reference the column "orders.customerId".
```

From then on you need the quotes in every query. With `customer_id` the problem never comes up, and that is the real reason for snake_case in a database.

MySQL has a different trap. Column names ignore case there, but table names depend on the system. On Linux, `Orders` and `orders` are two tables. On Windows and macOS they are one, so a query can work on your computer and fail on the server.

## HTML attributes lose capitals too

A browser reads attribute names as small letters. Here are three attempts and what arrives in JavaScript:

| In the HTML | In `element.dataset` |
| --- | --- |
| `data-user-id="5"` | `userId` |
| `data-userId="7"` | `userid` |
| `data-orderId="8"` | `orderid` |

Only the form with hyphens gives you camelCase in the script.

CSS variables are the exception among web names, because they do care about case. With `--mainColor` defined, `var(--maincolor)` finds nothing and uses the fallback.

## JSON between two languages

JSON has no rule for names. Problems start when a Python server sends `user_id` and a JavaScript page expects `userId`. JavaScript does not complain and gives you `undefined`.

Go hides it even better. For a field `UserID`, it accepts `userID` and `userid`, because it ignores case when it reads. With `user_id` it finds no match, reports no error and leaves the field at 0. Write the name down to be safe:

```go
type User struct {
	UserID int `json:"user_id"`
}
```

Choose one style for the API, and convert at one place, where the data enters your program. Many libraries can do it for you, so the rest of the code never sees the other style.

## Converting does not always go both ways

Acronyms and digits have no clear word boundary. This is what the [Case Converter](/case-converter) makes of three names, first to snake_case and then back to camelCase:

| Name | snake_case | Back to camelCase |
| --- | --- | --- |
| `orderTotal` | `order_total` | `orderTotal` |
| `userID` | `user_id` | `userId` |
| `readHTML` | `read_html` | `readHtml` |

If names have to survive the trip, write acronyms like words from the start: `userId` and `readHtml`.

## Names that cannot be used at all

- **A hyphen in a variable.** `user-name` means "user minus name" in most languages. In a shell, `export user-name=x` fails with "not a valid identifier".
- **A digit at the start.** `2ndTry` is not allowed in most languages.
- **Two names that differ only in case.** `Order.ts` and `order.ts` can't both exist in a folder on a normal Windows or macOS disk, but Git on Linux keeps both.

## Renaming a whole list

Paste the names into the [Case Converter](/case-converter), one per line. It keeps the order, so you can put the result next to the old names in a spreadsheet. For types from an API response, [JSON to TypeScript](/json-to-typescript) takes over the keys as they are.

## References

- [PostgreSQL: identifiers and key words](https://www.postgresql.org/docs/current/sql-syntax-lexical.html#SQL-SYNTAX-IDENTIFIERS)
- [MySQL: identifier case sensitivity](https://dev.mysql.com/doc/refman/8.4/en/identifier-case-sensitivity.html)
- [MDN: HTMLElement.dataset](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/dataset)
- [Go: encoding/json](https://pkg.go.dev/encoding/json#Marshal)
- [PEP 8: naming conventions](https://peps.python.org/pep-0008/#naming-conventions)
- [Microsoft: capitalization conventions](https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/capitalization-conventions)
