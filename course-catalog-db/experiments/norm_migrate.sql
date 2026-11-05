-- Load the flat registration facts into the normalized schema.
-- Run schema.sql in norm_demo first, then run this file.

INSERT INTO students (name, email)
SELECT student_name, student_email
FROM registrations
GROUP BY student_name, student_email
ORDER BY min(id);

INSERT INTO courses (id, title, description, credits)
SELECT course_id, course_title, '', max(credits)
FROM registrations
GROUP BY course_id, course_title;

INSERT INTO enrollments (course_id, student_id)
SELECT r.course_id, s.id
FROM registrations r
JOIN students s ON s.email = r.student_email
ORDER BY r.id;

