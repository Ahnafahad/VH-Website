# Instructor view of the mock solution sheet: design

## Why
Instructors need to go into any mock, read the solutions as students see them, and see how students did on each
question, MCQ and written.

## Approach
- **Chosen:** an instructor mode inside the existing `sheet.html` and `fbs-sheet.html`, same address
  (`/mocks/[slug]/solutions`). Solutions stay identical to what students see.
- Rejected: a separate React page. It would mean rebuilding the question, diagram and solution rendering.

## Behaviour
- **Access:** admin, super admin and instructor. Decided on the server; students never receive staff data.
  Staff land on the instructor view, with a switch to the student view. Linked from the admin mocks page.
- **Grid:** each cell shows the question number and a thin green / red / grey bar (right / wrong / skipped).
  Hover shows the counts and number of students; on a phone, tapping opens the question, which shows them.
- **Question page:** right, wrong and skipped counts; count and % per option, with the most common wrong
  answer highlighted; a tap opens the names of who got it wrong or skipped and which option each picked.
- **Most missed first:** a toggle that reorders the grid within each section.
- **Class summary (top):** students, average MCQ score, hardest questions, weakest section.
- **FBS written short answers:** green / amber / red (full / half / zero), from the per-question marks, with
  names on tap. A blank and a wrong answer are both zero.
- **Essays (FBS and BTH):** average out of the maximum, highest, lowest, spread chart, "marked X of Y".
  The BTH sheet gains a written section for this. FBS's two essay topics share one mark.
- **What is counted:** MCQ: submitted attempts, rejected OMR papers excluded, FBS sections counted only over
  students who sat them. Written: graded scripts only. Numbers are live on each page load.
- **Nothing to show:** unmarked written parts say "not marked yet". Mocks without loaded solutions
  (BTH Mock 6, FBS Mock 8, the pre-mocks) have no page yet.

## Not in scope
Online / offline filter, export, importing the missing solutions, changes to the student view.

## Left to the builder
Aggregation lives in a pure function with a test. Written item j of part k maps to the j-th written question of
that section (checked 10/10 on FBS Mocks 1-7); if counts do not match, show no statistics for that part.
