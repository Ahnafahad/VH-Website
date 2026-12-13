# DashboardScreen link/button inventory (before vs after)

Direct in DashboardScreen.tsx (identical before/after): /dashboard/attendance (now labelled "Attendance"), /dashboard/progress (now "Progress"), /settings (now "Settings"), /dashboard?product=<p> toggle.
Rendered children, all still rendered (same hrefs): MockBanner, MomentumMasthead digest anchors (#homework, #tests, #classes), NextClassTile, WeekStripTile, HomeworkTile (/dashboard/assignments/:id), UpcomingTestTile, GamesStrip (/mocks /sprint /essays /redline /vocab/home /marathon /games/mental-math /games/fbs-accounting /dashboard/book /printdesk; same visibility filters), SubjectsStrip (/dashboard/subjects/:s), StatBand, ResultsHub, DashboardLeaderboardWidget, ClassHistoryTile (resume, class rows, materials), AnnouncementsTile, LockedBanner.
Added: ClassHistoryTile row -> /dashboard/classes/:id/recording (when recording available); CompactLine (#homework / #classes) when empty.
Removed: none. The old recording chip text is now that link.
Anchors #homework and #classes still exist in every state.
