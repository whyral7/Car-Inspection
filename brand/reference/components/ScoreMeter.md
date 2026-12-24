# ScoreMeter

The score out of 10 with one decimal, its grade word, and five level segments.

- Grade and one line of context on the left, the number on the right (`score-font`, display 66px, -0.035em), "/10" small and muted.
- Five 3px segments underneath. Segment n fills at 2n − 1 (1, 3, 5, 7, 9), so 8.4 fills four. Ink when filled, `border` when not.
- Grades: 9.0 to 10 Excellent, 7.5 Very good, 6.0 Good, 4.5 Below average, under 4.5 Poor. No stars, no percentages.
- A 2.0 looks the same as a 9.8: the score is never coloured as a rating.
- `role="img"` with "Score 8.4 out of 10, very good". Fills once on the report; still with reduced motion.
- `ScoreChip` is the small version for lists.
