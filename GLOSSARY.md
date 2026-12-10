# Glossary

**Program**: An academic program managed by the Super Admin (e.g. BSIT, BSCS). Every Student belongs to at most one Program; a student record may have no Program on record. A Program is the student's course of study — not a Department, which owns events and has no students.
_Avoid_: course, major, department.

**Year Level**: A student's stage within their Program (e.g. 1st Year, 2nd Year), managed by the Super Admin. Every Student has at most one Year Level; a student record may have none.
_Avoid_: grade level, batch.

**Event targeting**: The restriction of an Event's audience by Program and/or Year Level. An empty list in a dimension means all students in that dimension; a student matches only when both dimensions match, and a student with no value in a restricted dimension does not match. Targeting is independent of the owning Department.
_Avoid_: scope, filter, audience restriction.
