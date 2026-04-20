# Venue and Computer Lab Allocation System Prototype

This prototype demonstrates an automated academic scheduling workflow that replaces manual allocation with role-based access, constraint validation, and dynamic timetable management.

## Problem Coverage

The prototype addresses the documented challenges in manual scheduling:
- Time-consuming venue and lab allocation
- Human errors such as double bookings and clashes
- Poor utilization due to underbooking and overbooking

## Implemented Roles

- Admin: full control over venues, courses, users, timetable visibility, audit logs, and backup tools.
- Scheduler: creates allocations with automatic hard-constraint validation.
- Lecturer: read-only view of personal timetable allocations.
- Student: read-only view of enrolled course timetable entries.

## Implemented Functionalities

1. Role-based Sign-In
- Role selection and mock authentication.
- Role-specific dashboard and navigation permissions.

2. Core Domain Entities
- Venues with capacity and lab/computer attributes.
- Courses with group size, group section, and lab requirement.
- Users with role assignments.
- Allocations linking course, venue, lecturer, date, and time.

3. Constraint-Based Scheduling
- Hard constraints enforced before saving an allocation:
	- No overlapping venue bookings
	- No lecturer overlap in same time slot
	- Course group overlap prevention
	- Venue capacity must meet course group size
	- Lab-required courses must use computer labs
	- Booking time must be within operating hours (07:00-19:00)

4. Dynamic Timetable Generation
- Real-time timetable generated from allocation records.
- Filter support by date, venue, lecturer, course, and text search.
- Role-aware timetable views (read-only for lecturer and student).

5. Administrative Dashboard
- Add and remove venues.
- Add and remove courses.
- Add and remove users/roles.
- Monitor operational metrics.

6. Transparency and Accountability
- Activity log for major system actions.
- Audit view for timestamped actor/action history.

7. Backup and Recovery (Prototype)
- Export system data to JSON backup.
- Import JSON backup for recovery simulation.

## Scope Alignment

- In-Scope implemented:
	- Automated venue allocation engine
	- Role-based dashboards
	- Scheduling and conflict validation
- Out-of-Scope kept as requested:
	- AI optimization engine
	- Dedicated mobile application

## Technology Used in This Prototype

- Vite
- Vanilla JavaScript
- CSS

## How to Run

- npm run dev
- npm run build
- npm run preview

## VS Code Integration

- Task: Run Campus Prototype
- Debug profile: Launch Edge at Vite
