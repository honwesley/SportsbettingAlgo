# NBA hypotheses — the table

The NBA model is a stack of hypotheses. Only **Confirmed** rows enter the model. Sources: Muse drafts, Gemini (ideaman) batch 1.

| ID | In plain words | Market | Verdict | Result |
|---|---|---|---|---|
| H-NBA-001 | Our totals formula spots when the opening total is wrong; the line moves our way by tip-off. | total, pregame open | ✅ Confirmed (1) | CLV +0.93, n=261 |
| H-NBA-002 | A team that rested 2+ more days than its opponent covers the spread more often. | spread, pregame | ⏳ Draft | — |
| H-NBA-003 | Teams playing their second game in two nights score less; games go under. | total, pregame | ⏳ Draft | — |
| H-NBA-004 | How two teams' speeds combine predicts game pace better than just averaging them. | total, pregame | ⏳ Draft | — |
| H-NBA-005 | Some arenas help the home team more than others; one league-wide home edge is too crude. | moneyline/spread, pregame | ⏳ Draft | — |
| H-NBA-006 | Our live win % is too confident early in games, even after the calibration patch. | live moneyline | ⏳ Draft | — |
| H-NBA-007 | When a star is ruled out, the opening line does not move enough. | spread, pregame open | ⏳ Draft | — |
| H-NBA-008 | Teams shooting unusually hot from three cool off; bet against them. | spread, pregame | ⏳ Draft | — |
| H-NBA-009 | Teams that just blew someone out come out flat next game. | spread, pregame | ⏳ Draft | — |
| H-NBA-010 | Opening totals are set too low when both teams play fast. | total, pregame open | ⏳ Draft | — |
| H-NBA-011 | Faster-than-average matchups go over the opening total | total, pregame open | ✅ Confirmed (1) | slope 0.15, CLV 0.41 |
| H-NBA-012 | Offensive efficiency above what the total implies pushes the total up | total, pregame open | ✅ Confirmed (1) | slope 0.122, CLV 1.37 |
| H-NBA-013 | Back-to-back teams drag the total down | total, pregame open | ✅ Confirmed (1) | slope 0.411, CLV 0.64 |
| H-NBA-014 | Recent hot 3-point shooting cools off; total comes down | total, pregame open | ✅ Confirmed (1) | slope 0.052, CLV 0.25 |
| H-NBA-015 | Recent over/under trend slightly reverses | total, pregame open | ❌ Rejected (0) | slope -0.04, CLV -0.64 |
| H-NBA-016 | High free-throw-rate teams push the total up | total, pregame open | ❓ Inconclusive (0) | slope 0.112, CLV -0.73 |
| H-NBA-017 | Altitude games (Denver/Utah) score more than the open expects | total, pregame open | ❓ Inconclusive (0) | slope 0.235, CLV 0.0 |
| H-NBA-018 | Regulars sitting out drag the total down | total, pregame open | ✅ Confirmed (1) | slope 0.517, CLV 1.0 |
| H-NBA-019 | Tanking teams leak points; total goes up | total, pregame open | ✅ Confirmed (1) | slope 0.486, CLV 0.62 |
| H-NBA-020 | Third game in four nights drags scoring down | total open | ⏳ Draft | — |
| H-NBA-021 | Long road trips wear teams down | spread close | ⏳ Draft | — |
| H-NBA-022 | First game home after a long trip is flat | spread close | ⏳ Draft | — |
| H-NBA-023 | Extra rest helps more in the playoffs | spread close | ⏳ Draft | — |
| H-NBA-024 | Back-to-back hurts defense more than offense | total/team total | ⏳ Draft | — |
| H-NBA-025 | Early tip after late game hurts | spread close | ⏳ Draft | — |
| H-NBA-026 | West-to-east travel hurts | spread close | ⏳ Draft | — |
| H-NBA-027 | East-to-west travel is easier | spread close | ⏳ Draft | — |
| H-NBA-028 | Rest matters more for old teams | spread close | ⏳ Draft | — |
| H-NBA-029 | Schedule density raises fouls | total open | ⏳ Draft | — |
| H-NBA-030 | Slow teams drag fast teams down more than vice versa | total open | ⏳ Draft | — |
| H-NBA-031 | Pace rises in close games late | live total | ⏳ Draft | — |
| H-NBA-032 | Blowouts slow down | live total | ⏳ Draft | — |
| H-NBA-033 | Three-point-heavy teams have volatile totals | total close | ⏳ Draft | — |
| H-NBA-034 | Turnover-prone teams speed games up | total open | ⏳ Draft | — |
| H-NBA-035 | Offensive rebounding extends possessions | total open | ⏳ Draft | — |
| H-NBA-036 | Free-throw heavy games go over late | live total | ⏳ Draft | — |
| H-NBA-037 | Transition teams score early in clock | quarter total | ⏳ Draft | — |
| H-NBA-038 | Half-court teams start slow | quarter total | ⏳ Draft | — |
| H-NBA-039 | Pace regresses after extreme games | total open | ⏳ Draft | — |
| H-NBA-040 | Hot free-throw shooting does not persist | total open | ⏳ Draft | — |
| H-NBA-041 | Cold 3PT teams bounce back | spread close | ⏳ Draft | — |
| H-NBA-042 | Opponent 3PT% allowed is mostly luck | spread close | ⏳ Draft | — |
| H-NBA-043 | Midrange-heavy teams underperform totals | total open | ⏳ Draft | — |
| H-NBA-044 | Rim pressure travels | spread close | ⏳ Draft | — |
| H-NBA-045 | Shooting slumps cluster by player | spread close | ⏳ Draft | — |
| H-NBA-046 | Corner-three rate predicts efficiency | total open | ⏳ Draft | — |
| H-NBA-047 | Pull-up shooting is volatile | spread close | ⏳ Draft | — |
| H-NBA-048 | Catch-and-shoot regresses less | total open | ⏳ Draft | — |
| H-NBA-049 | Free-throw rate persists | total open | ⏳ Draft | — |
| H-NBA-050 | Switch-everything defenses slow stars | player props | ⏳ Draft | — |
| H-NBA-051 | Drop coverage concedes pull-up threes | player props | ⏳ Draft | — |
| H-NBA-052 | Foul-prone bigs change totals | live total | ⏳ Draft | — |
| H-NBA-053 | Rim protection suppresses totals | total open | ⏳ Draft | — |
| H-NBA-054 | Defensive rebounding ends runs | total open | ⏳ Draft | — |
| H-NBA-055 | Pressing teams force pace | total open | ⏳ Draft | — |
| H-NBA-056 | Zone defenses slow the game | total open | ⏳ Draft | — |
| H-NBA-057 | Mismatch hunting raises efficiency | spread close | ⏳ Draft | — |
| H-NBA-058 | Help defense concedes corner threes | total open | ⏳ Draft | — |
| H-NBA-059 | Defensive rating regresses early season | spread close | ⏳ Draft | — |
| H-NBA-060 | Lineup continuity helps | spread close | ⏳ Draft | — |
| H-NBA-061 | New starter hurts early | spread close | ⏳ Draft | — |
| H-NBA-062 | Bench depth matters on B2B | spread close | ⏳ Draft | — |
| H-NBA-063 | Star minutes load predicts rest | props/spread | ⏳ Draft | — |
| H-NBA-064 | Usage concentration is fragile | spread open | ⏳ Draft | — |
| H-NBA-065 | Two-star teams are resilient | spread open | ⏳ Draft | — |
| H-NBA-066 | Point guard absence slows pace | total open | ⏳ Draft | — |
| H-NBA-067 | Center absence raises pace | total open | ⏳ Draft | — |
| H-NBA-068 | Returning star boosts first game back | spread close | ⏳ Draft | — |
| H-NBA-069 | Returning star rusts first game back | player props | ⏳ Draft | — |
| H-NBA-070 | Rookie starters are volatile | spread close | ⏳ Draft | — |
| H-NBA-071 | Veteran benches stabilize | live spread | ⏳ Draft | — |
| H-NBA-072 | Small-ball lineups raise totals | total open | ⏳ Draft | — |
| H-NBA-073 | Twin-towers lineups lower totals | total open | ⏳ Draft | — |
| H-NBA-074 | Foul trouble for stars swings live line too far | live spread | ⏳ Draft | — |
| H-NBA-075 | Opening totals are soft on Sundays | total open | ⏳ Draft | — |
| H-NBA-076 | National TV games get sharper lines | spread/total open | ⏳ Draft | — |
| H-NBA-077 | Big favorites get bet up too far | spread close | ⏳ Draft | — |
| H-NBA-078 | Home underdogs cover | spread close | ⏳ Draft | — |
| H-NBA-079 | Road favorites are overpriced | spread close | ⏳ Draft | — |
| H-NBA-080 | Totals near key numbers stick | total close | ⏳ Draft | — |
| H-NBA-081 | Steam moves overshoot | spread/total | ⏳ Draft | — |
| H-NBA-082 | Injury news moves spread too much | spread open | ⏳ Draft | — |
| H-NBA-083 | Public teams are overpriced | spread close | ⏳ Draft | — |
| H-NBA-084 | Low-total games go under more | total close | ⏳ Draft | — |
| H-NBA-085 | Runs regress | live spread | ⏳ Draft | — |
| H-NBA-086 | Halftime lead is overvalued | live spread | ⏳ Draft | — |
| H-NBA-087 | Third-quarter starts are noisy | quarter total | ⏳ Draft | — |
| H-NBA-088 | Fouling endgame inflates totals | live total | ⏳ Draft | — |
| H-NBA-089 | Intentional fouling starts too late in model | live total | ⏳ Draft | — |
| H-NBA-090 | Timeouts stop runs | live spread | ⏳ Draft | — |
| H-NBA-091 | Challenge success swings momentum | live spread | ⏳ Draft | — |
| H-NBA-092 | Bonus early raises scoring | quarter total | ⏳ Draft | — |
| H-NBA-093 | Star sits, bench holds | live spread | ⏳ Draft | — |
| H-NBA-094 | Garbage time inflates totals | live total | ⏳ Draft | — |
| H-NBA-095 | Close-game pace rises | live total | ⏳ Draft | — |
| H-NBA-096 | First to 10 means little | live moneyline | ⏳ Draft | — |
| H-NBA-097 | Quarter breaks reset shooting | live total | ⏳ Draft | — |
| H-NBA-098 | Overtime probability mispriced | live moneyline | ⏳ Draft | — |
| H-NBA-099 | Two-for-one end of quarter | quarter total | ⏳ Draft | — |
| H-NBA-100 | Revenge games are real | spread close | ⏳ Draft | — |
| H-NBA-101 | Playoff seeding urgency late season | spread close | ⏳ Draft | — |
| H-NBA-102 | Eliminated teams tank harder late | spread close | ⏳ Draft | — |
| H-NBA-103 | Rivalry games go under | total open | ⏳ Draft | — |
| H-NBA-104 | Christmas/national showcase overs | total open | ⏳ Draft | — |
| H-NBA-105 | Contract-year players pop | player props | ⏳ Draft | — |
| H-NBA-106 | Trade-deadline disruption | spread close | ⏳ Draft | — |
| H-NBA-107 | New coach bounce | spread close | ⏳ Draft | — |
| H-NBA-108 | Long losing streaks snap | spread close | ⏳ Draft | — |
| H-NBA-109 | Winning streaks get overpriced | spread close | ⏳ Draft | — |
| H-NBA-110 | Altitude effect is B2B-specific | total open | ⏳ Draft | — |
| H-NBA-111 | Referee crews affect totals | total open | ⏳ Draft | — |
| H-NBA-112 | Arena shooting background matters | total open | ⏳ Draft | — |
| H-NBA-113 | Crowd size affects home edge | spread close | ⏳ Draft | — |
| H-NBA-114 | Early-season totals are soft | total open | ⏳ Draft | — |
| H-NBA-115 | Fitted weights beat hand-set weights | total open | ⏳ Draft | — |
| H-NBA-116 | Flipped ou10 sign helps | total open | ⏳ Draft | — |
| H-NBA-117 | Threshold 1.5 beats 2.0 | total open | ⏳ Draft | — |
| H-NBA-118 | Threshold 2.5 beats 2.0 | total open | ⏳ Draft | — |
| H-NBA-119 | Spread formula mirrors totals | spread open | ⏳ Draft | — |
| H-NBA-120 | Teams playing their third game in four nights on the road fade in the second half. | 2H spread close | ⏳ Draft | — |
| H-NBA-121 | Visiting teams playing in Denver on the second night of a back-to-back struggle against the opening total. | team total open | ⏳ Draft | — |
| H-NBA-122 | Teams returning home after a 4+ game road trip underperform in their first game back. | spread open | ⏳ Draft | — |
| H-NBA-123 | Eastward cross-country travel on a back-to-back hurts first-quarter performance more than fourth-quarter performance. | 1Q spread close | ⏳ Draft | — |
| H-NBA-124 | Teams with 3+ days of rest show early offensive rust in the first quarter. | 1Q total close | ⏳ Draft | — |
| H-NBA-125 | When two top-5 pace teams meet, the opening total is still set too low. | total open | ⏳ Draft | — |
| H-NBA-126 | High-free-throw-rate teams paired with high-foul-rate defenses push games over the total. | total close | ⏳ Draft | — |
| H-NBA-127 | Extreme three-point volume teams have higher variance, making big underdogs more likely to win outright. | spread close | ⏳ Draft | — |
| H-NBA-128 | Slow-paced half-court teams control tempo better when playing as home favorites. | total open | ⏳ Draft | — |
| H-NBA-129 | Teams with high offensive rebound rates extend possessions and inflate second-half totals against poor defensive rebounding teams. | 2H total close | ⏳ Draft | — |
| H-NBA-130 | Teams shooting unsustainably hot from three over their last 3 games regress downward in their next outing. | team total open | ⏳ Draft | — |
| H-NBA-131 | Teams suffering an extreme cold shooting night on open looks bounce back in the first quarter of their next game. | 1Q spread open | ⏳ Draft | — |
| H-NBA-132 | Opponents of teams that just allowed >45% three-point shooting see inflated team totals that go under. | team total close | ⏳ Draft | — |
| H-NBA-133 | Free throw percentage anomalies in a team's last 5 games have zero predictive value, yet move opening totals. | total open | ⏳ Draft | — |
| H-NBA-134 | High-volume midrange teams experience less scoring variance and cover narrow spreads more reliably than 3PT-heavy teams. | spread close | ⏳ Draft | — |
| H-NBA-135 | Teams that foul frequently struggle against elite free-throw-shooting teams late in close games. | spread close | ⏳ Draft | — |
| H-NBA-136 | Turnover-prone offenses facing high-steal defenses underperform their first-half team total. | 1H team total close | ⏳ Draft | — |
| H-NBA-137 | Teams allowing high corner-three frequency get punished by teams with high corner-three attempt rates. | team total open | ⏳ Draft | — |
| H-NBA-138 | Rim-protecting centers suppress opponent paint scoring more effectively in the first half before foul trouble accumulates. | 1H team total close | ⏳ Draft | — |
| H-NBA-139 | Switch-heavy defenses reduce opponent assist rates and force isolation possessions that slow down totals. | total open | ⏳ Draft | — |
| H-NBA-140 | When a team's primary usage star sits out (DNP), the market over-adjusts the total downward. | total close | ⏳ Draft | — |
| H-NBA-141 | When a team's starting point guard is out, first-quarter turnovers spike and team totals go under. | 1Q team total close | ⏳ Draft | — |
| H-NBA-142 | Teams tightening their rotation to <=8 players in non-OT regular season games cover second-half spreads. | 2H spread close | ⏳ Draft | — |
| H-NBA-143 | Heavy-minute starters (>=38 mins) in an overtime game underperform in their very next game. | spread open | ⏳ Draft | — |
| H-NBA-144 | When a rookie makes his first career start, the team underperforms in the first quarter. | 1Q spread close | ⏳ Draft | — |
| H-NBA-145 | Opening totals that move by >=3.5 points toward the over still under-predict the final score. | total close | ⏳ Draft | — |
| H-NBA-146 | Spreads crossing the key number of 5 or 7 from open to close create value on the opposite side. | spread close | ⏳ Draft | — |
| H-NBA-147 | Heavy road favorites (-10 or more) are overbet by the public near tip-off, creating closing value on the home dog. | spread close | ⏳ Draft | — |
| H-NBA-148 | Totals set above 240.5 have historically been inflated and favor the under. | total close | ⏳ Draft | — |
| H-NBA-149 | Moneyline underdogs priced between +130 and +170 offer better ROI than comparable point spreads. | moneyline close | ⏳ Draft | — |
| H-NBA-150 | When a heavy pregame favorite trails by 10+ points at the end of Q1, they cover the live full-game spread. | live spread | ⏳ Draft | — |
| H-NBA-151 | Games with <=35 combined points in the first quarter due to cold shooting bounce back in Q2. | live 2Q total | ⏳ Draft | — |
| H-NBA-152 | Games tied or within 2 points entering the final 2 minutes go over live totals due to intentional fouling. | live total | ⏳ Draft | — |
| H-NBA-153 | A 12-0 run in the first half triggers an immediate counter-run, making live fading profitable. | live spread | ⏳ Draft | — |
| H-NBA-154 | Blowouts entering Q4 (>=22 point lead) go under live totals because bench units milk the shot clock. | live 4Q total | ⏳ Draft | — |
| H-NBA-155 | Teams eliminated from playoff contention in the final 10 games of the season fail to cover against playoff-seeded opponents. | spread close | ⏳ Draft | — |
| H-NBA-156 | Teams that lost by >=25 points in their previous game cover the spread in their next game. | spread open | ⏳ Draft | — |
| H-NBA-157 | Playoff revenge narratives (losing a playoff series the prior spring) have zero real ATS edge. | spread close | ⏳ Draft | — |
| H-NBA-158 | Teams on the final game of a long road trip before the All-Star break underperform. | spread close | ⏳ Draft | — |
| H-NBA-159 | Teams playing on Christmas Day go under the closing total at a higher rate than standard December games. | total close | ⏳ Draft | — |
| H-NBA-160 | Early weekend afternoon tip-offs (before 3:30 PM local time) produce lower-scoring first halves. | 1H total close | ⏳ Draft | — |
| H-NBA-161 | Home teams get a stronger whistle in the fourth quarter of close games, boosting home ATS covers. | spread close | ⏳ Draft | — |
| H-NBA-162 | Playoff-atmosphere national TV games (TNT/ESPN/ABC) have tighter whistles and go under closing totals. | total close | ⏳ Draft | — |
| H-NBA-163 | High-altitude venues (Denver and Utah) see faster pace in the first quarter before fatigue sets in. | 1Q total close | ⏳ Draft | — |
| H-NBA-164 | Teams playing in neutral-site international games (Paris/Mexico City) shoot worse from three than usual. | total close | ⏳ Draft | — |
| H-NBA-165 | Starting centers facing teams allowing the most paint points exceed their rebound props. | player props | ⏳ Draft | — |
| H-NBA-166 | Secondary scorers exceed their points props when the team's #1 usage player is out. | player props | ⏳ Draft | — |
| H-NBA-167 | High-assist point guards go under their assist props against switch-everything defenses. | player props | ⏳ Draft | — |
| H-NBA-168 | Star players on heavy favorites (-13.5 or more) go under their points props due to fourth-quarter benchings. | player props | ⏳ Draft | — |
| H-NBA-169 | Three-point specialists playing on the second night of a road back-to-back fall short on their 3PM props. | player props | ⏳ Draft | — |
| H-NBA-170 | Underdogs of +7 to +11 points go over their team total more often than they cover the spread. | team total close | ⏳ Draft | — |
| H-NBA-171 | Home favorites implied to score >=122.5 points struggle to clear their opening team total. | team total open | ⏳ Draft | — |
| H-NBA-172 | Road teams facing top-3 defensive rating teams on 1 day of rest go under their team total. | team total close | ⏳ Draft | — |
| H-NBA-173 | Teams coming off an overtime loss score fewer points than their team total in their next outing. | team total open | ⏳ Draft | — |
| H-NBA-174 | High-turnover road underdogs underperform their team total against elite transition teams. | team total close | ⏳ Draft | — |
| H-NBA-175 | Road favorites start fast and cover first-quarter spreads at a higher rate than full-game spreads. | 1Q spread close | ⏳ Draft | — |
| H-NBA-176 | Teams with strong bench net ratings outperform in the second quarter. | 2Q spread close | ⏳ Draft | — |
| H-NBA-177 | Teams trailing by 12 to 18 points at halftime cover the third-quarter spread. | 3Q spread close | ⏳ Draft | — |
| H-NBA-178 | First-half totals are priced too tightly to half of the full-game total, ignoring 4Q foul inflation. | 1H total close | ⏳ Draft | — |
| H-NBA-179 | Third-quarter totals go over when both teams shot poorly in the first half despite high shot quality/pace. | 2H total close | ⏳ Draft | — |
| H-NBA-180 | Recency-weighted rolling stats (exponential decay, half-life 12 games) outperform unweighted season averages. | spread close | ⏳ Draft | — |
| H-NBA-181 | Capping individual game margin at +/-20 points when computing rolling net rating improves out-of-sample spread prediction. | spread close | ⏳ Draft | — |
| H-NBA-182 | Separate offensive and defensive home-court adjustments outperform a single flat home-court constant. | total close | ⏳ Draft | — |
| H-NBA-183 | Opponent-adjusted efficiency metrics outperform raw box-score efficiency by >0.25 points per game. | spread close | ⏳ Draft | — |
| H-NBA-184 | Early-season predictions (games 1-15) improve significantly by blending 60% prior-season priors with current data. | spread open | ⏳ Draft | — |
| H-NBA-185 | Teams playing a back-to-back where both games are at home suffer minimal penalty compared to road B2Bs. | spread open | ⏳ Draft | — |
| H-NBA-186 | When a rested team (2+ days rest) faces a team on the second night of a road-road back-to-back, the rested team dominates Q4. | 4Q spread close | ⏳ Draft | — |
| H-NBA-187 | Two-game mini-series in the same city (baseball-style) favor the team that lost Game 1 in Game 2. | spread close | ⏳ Draft | — |
| H-NBA-188 | Two-game mini-series in the same city trend toward the under in Game 2. | total close | ⏳ Draft | — |
| H-NBA-189 | Teams playing their 5th game in 7 nights experience a sharp drop in three-point accuracy. | team total close | ⏳ Draft | — |
| H-NBA-190 | Matchups between a top-5 fast-break team and a bottom-5 transition defense produce inflated first-quarter overs. | 1Q total close | ⏳ Draft | — |
| H-NBA-191 | Teams with very low turnover rates (<11.5%) prevent opponent run-outs and suppress game totals. | total close | ⏳ Draft | — |
| H-NBA-192 | Teams that rely heavily on offensive rebounding get burned in transition defense when they miss. | team total close | ⏳ Draft | — |
| H-NBA-193 | High-assist teams (AST/FGM >66%) outperform in the second half against zone or pack-line defenses. | 2H spread close | ⏳ Draft | — |
| H-NBA-194 | Games where both teams rank bottom-8 in free throw rate move quickly and finish under the total. | total open | ⏳ Draft | — |
| H-NBA-195 | A team that wins despite shooting <40% from the field regresses negatively in its next game. | spread open | ⏳ Draft | — |
| H-NBA-196 | A team that loses despite shooting >52% from the field and >40% from three is undervalued in its next game. | spread open | ⏳ Draft | — |
| H-NBA-197 | First-half three-point shooting outliers (>48% on >=20 3PA) regress sharply in the third quarter. | 2H team total close | ⏳ Draft | — |
| H-NBA-198 | Teams with a large gap between expected eFG% (based on shot zones) and actual eFG% over 10 games revert toward expected. | spread close | ⏳ Draft | — |
| H-NBA-199 | Opponents shooting >88% from the free-throw line against a defense over 5 games does not persist, creating total value. | total close | ⏳ Draft | — |
| H-NBA-200 | Teams that allow a high rate of rim attempts struggle against teams with elite driving/paint volume. | team total close | ⏳ Draft | — |
| H-NBA-201 | Defenses that force high mid-range frequency suppress opponent scoring efficiency against analytics-driven offenses. | team total close | ⏳ Draft | — |
| H-NBA-202 | Poor defensive rebounding teams get crushed in fourth quarters by physical, high-OREB opponents. | 4Q spread close | ⏳ Draft | — |
| H-NBA-203 | Teams with elite perimeter steal rates disrupt offenses that rely on high-pass-volume motion schemes. | 1H team total close | ⏳ Draft | — |
| H-NBA-204 | Defenses ranked bottom-5 in defensive rating on the road perform significantly worse in Q1 than at home. | 1Q team total close | ⏳ Draft | — |
| H-NBA-205 | When a team's primary rim-protecting center is DNP, the opponent beats its team total. | team total close | ⏳ Draft | — |
| H-NBA-206 | Teams with a starter returning from a >=10-game injury absence underperform in the first half. | 1H spread close | ⏳ Draft | — |
| H-NBA-207 | When two key starters on the same team are DNP, the market over-penalizes the team's spread. | spread close | ⏳ Draft | — |
| H-NBA-208 | Teams whose starters play >=72% of total minutes over the last 5 games fade in the fourth quarter. | 4Q spread close | ⏳ Draft | — |
| H-NBA-209 | Mid-season trade acquisitions playing their first game with a new team depress the game total. | total close | ⏳ Draft | — |
| H-NBA-210 | Reverse line movement (spread moves toward underdog despite favorite profile) signals sharp value on the underdog. | spread close | ⏳ Draft | — |
| H-NBA-211 | Opening totals released on Sunday mornings for Monday games have wider error than weekday openers. | total open | ⏳ Draft | — |
| H-NBA-212 | Pick'em games (-1 to +1) where the line flips favorite from open to close favor the new favorite. | spread close | ⏳ Draft | — |
| H-NBA-213 | Totals that drop by >=4 points from open to close still go under at a profitable rate. | total close | ⏳ Draft | — |
| H-NBA-214 | Large moneyline favorites (-450 or shorter) win at a rate slightly below implied breakeven due to vig shading. | moneyline close | ⏳ Draft | — |
| H-NBA-215 | When both teams shoot >58% FG in the first quarter, the live 2Q total is set too high. | live 2Q total | ⏳ Draft | — |
| H-NBA-216 | A team committing >=8 turnovers in the first quarter recovers ball security and covers the 2Q spread. | live 2Q spread | ⏳ Draft | — |
| H-NBA-217 | When a star player picks up 3 fouls in the first half, his team's 3Q performance improves when he returns. | 3Q spread close | ⏳ Draft | — |
| H-NBA-218 | Overtime periods average more points per minute than regulation due to immediate bonus free throws. | live OT total | ⏳ Draft | — |
| H-NBA-219 | Teams trailing by 20+ points at halftime that cut the deficit to <=10 by end of Q3 stall out in Q4. | live 4Q spread | ⏳ Draft | — |
| H-NBA-220 | NBA Cup (In-Season Tournament) group-stage games with point-differential tiebreakers go over closing totals. | total close | ⏳ Draft | — |
| H-NBA-221 | Teams on a 6+ game losing streak cover the spread at a higher rate than the market expects. | spread open | ⏳ Draft | — |
| H-NBA-222 | Teams on a 7+ game winning streak are overvalued by the public and fail to cover. | spread close | ⏳ Draft | — |
| H-NBA-223 | Teams playing their first home game after firing a head coach cover the spread. | spread close | ⏳ Draft | — |
| H-NBA-224 | Final regular-season game of the year (Game 82) games with no seeding stakes go over closing totals. | total close | ⏳ Draft | — |
| H-NBA-225 | Games with high early foul counts (>=12 combined fouls in Q1) trigger tighter game management and go under live totals. | 2H total close | ⏳ Draft | — |
| H-NBA-226 | Back-to-back games played in the same city between two teams (e.g., Lakers/Clippers) eliminate travel fatigue. | spread open | ⏳ Draft | — |
| H-NBA-227 | Home teams in arenas with strong home-court altitude/travel isolation (DEN, UTA, POR, MIA) cover 1Q spreads. | 1Q spread close | ⏳ Draft | — |
| H-NBA-228 | Games with extended replay reviews or delays in the final 2 minutes boost over hit rates. | live total | ⏳ Draft | — |
| H-NBA-229 | Season openers (first game of the regular season) go under closing totals. | total close | ⏳ Draft | — |
| H-NBA-230 | Power forwards/centers facing teams that switch heavily exceed their offensive rebound props. | player props | ⏳ Draft | — |
| H-NBA-231 | High-usage guards facing drop-coverage defenses exceed their points + assists props. | player props | ⏳ Draft | — |
| H-NBA-232 | Players playing against their former team for the first time in that arena exceed their points prop. | player props | ⏳ Draft | — |
| H-NBA-233 | Backup point guards see a spike in assists when the starting shooting guard is out. | player props | ⏳ Draft | — |
| H-NBA-234 | Players who fouled out or had 5 fouls in their previous game have zero carry-over foul trouble in the next game. | player props | ⏳ Draft | — |
| H-NBA-235 | Teams playing on 0 days rest (B2B) against a team with 2+ days rest go under their team total. | team total close | ⏳ Draft | — |
| H-NBA-236 | Home underdogs of +5 to +8.5 points go over their opening team total. | team total open | ⏳ Draft | — |
| H-NBA-237 | Teams coming off a game where they scored >=135 points regress below their team total in their next game. | team total close | ⏳ Draft | — |
| H-NBA-238 | Teams coming off a game where they scored <=92 points bounce back over their opening team total. | team total open | ⏳ Draft | — |
| H-NBA-239 | Top-5 offensive rebounding teams go over their team total when favored by >=6 points. | team total close | ⏳ Draft | — |
| H-NBA-240 | Home teams on the second night of a back-to-back fade in the fourth quarter rather than the first half. | 2H spread close | ⏳ Draft | — |
| H-NBA-241 | Games with high first-half free throw volume (>=28 combined FTA) go under the second-half total. | 2H total close | ⏳ Draft | — |
| H-NBA-242 | First-quarter totals in games between two bottom-10 defenses go over at a higher rate than full-game totals. | 1Q total close | ⏳ Draft | — |
| H-NBA-243 | Favorites leading by >=15 points at halftime fail to cover the second-half spread. | 2H spread close | ⏳ Draft | — |
| H-NBA-244 | Fourth-quarter totals in close games (margin <=4 entering Q4) go over when both teams have high FT%. | 4Q total close | ⏳ Draft | — |
| H-NBA-245 | Predicting four-factor components (eFG%, TOV%, OREB%, FTr) separately and combining them beats direct point-differential regression. | spread close | ⏳ Draft | — |
| H-NBA-246 | Training models using Huber loss (robust to outliers) beats MSE loss on NBA spread prediction. | spread close | ⏳ Draft | — |
| H-NBA-247 | Pace-interaction features (Team A pace * Team B pace) outperform additive pace features for totals. | total close | ⏳ Draft | — |
| H-NBA-248 | Calibrating predicted win probabilities using Platt scaling on historical closing spreads improves moneyline EV. | moneyline close | ⏳ Draft | — |
| H-NBA-249 | Down-weighting April regular-season games during model training prevents late-season tanking noise from corrupting core weights. | spread close | ⏳ Draft | — |
| H-NBA-250 | Teams playing their first game back from an All-Star break go under the opening total. | total open | ⏳ Draft | — |
| H-NBA-251 | West Coast teams playing a 12:00 PM or 1:00 PM ET matinee on the East Coast fail to cover 1Q spreads. | 1Q spread close | ⏳ Draft | — |
| H-NBA-252 | Teams with high three-point attempt rate (>=44% of FGA) paired with low free-throw rate struggle on the road. | spread close | ⏳ Draft | — |
| H-NBA-253 | Teams shooting <68% from the free-throw line over a 4-game span rebound positively in close games. | spread close | ⏳ Draft | — |
| H-NBA-254 | Teams that surrender high opponent assist rates struggle against disciplined motion offenses. | team total open | ⏳ Draft | — |
| H-NBA-255 | When a team's top two rebounders are both DNP, the opponent dominates second-chance points and covers. | spread close | ⏳ Draft | — |
| H-NBA-256 | Totals in games between two sub-.350 winning-percentage teams late in the season are priced too low. | total close | ⏳ Draft | — |
| H-NBA-257 | When a game has zero lead changes in the first quarter and one team leads by 14+, the trailing team covers Q2. | live 2Q spread | ⏳ Draft | — |
| H-NBA-258 | Teams playing the final game of a 5+ game homestand show complacency and fail to cover. | spread open | ⏳ Draft | — |
| H-NBA-259 | Back-to-back games in high-humidity/warm-weather cities (Miami, Orlando, Phoenix) hurt visiting teams on Sunday afternoon. | spread close | ⏳ Draft | — |
| H-NBA-260 | High-volume three-point shooters playing against bottom-5 perimeter defense (opponent 3PA allowed) exceed 3PM props. | player props | ⏳ Draft | — |
| H-NBA-261 | Favorites of -11 or more go under their team total more often than they cover the spread. | team total close | ⏳ Draft | — |
| H-NBA-262 | Teams on the second night of a back-to-back start slower in Q1 than their full-game rating implies. | 1Q spread close | ⏳ Draft | — |
| H-NBA-263 | Separating garbage-time possessions (margin >20 with <5:00 in Q4) when calculating team pace improves total predictions. | total close | ⏳ Draft | — |
| H-NBA-264 | Teams playing 4 games in 5 nights (rare schedule compression) experience severe fourth-quarter collapse. | 4Q spread close | ⏳ Draft | — |
| H-NBA-265 | Teams with high assist-to-turnover ratios (>2.1) maintain efficiency in close fourth quarters. | spread close | ⏳ Draft | — |
| H-NBA-266 | Teams whose opponent shot <25% from three in their prior game see inflated defensive ratings that regress. | spread open | ⏳ Draft | — |
| H-NBA-267 | Opening spreads that sit on half-points (-3.5, -5.5, -7.5) move toward the whole number when sharp action enters. | spread open | ⏳ Draft | — |
| H-NBA-268 | When the pregame favorite leads by >=16 points at the end of Q1, the game goes under the live total. | live total | ⏳ Draft | — |
| H-NBA-269 | Modeling team total projections independently and summing them beats modeling game totals directly. | total close | ⏳ Draft | — |
