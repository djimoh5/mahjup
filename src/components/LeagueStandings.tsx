import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import type { LeagueMember } from '../services/league.service';
import type { LeagueMemberStat, LeagueStats } from '../../model/league.model';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

interface Props {
  members: LeagueMember[];
  stats: LeagueStats | null;
  nameOf: (member: LeagueMember) => string;
  isEditing: boolean;
  onAdjustPoints: (member: LeagueMember, stat: LeagueMemberStat) => void;
  onRemoveMember: (member: LeagueMember) => void;
}

/** Points leaderboard. Stats arrive already ranked; players level on points share a place. */
export default function LeagueStandings({ members, stats, nameOf, isEditing, onAdjustPoints, onRemoveMember }: Props) {
  const ranked = stats?.members ?? [];
  const statOf = new Map(ranked.map(s => [s.userId as string, s]));
  const order = new Map(ranked.map((s, i) => [s.userId as string, i]));
  const rows = [...members].sort((a, b) => (order.get(a.oid) ?? 0) - (order.get(b.oid) ?? 0));

  return (
    <>
      <Typography component="h3" sx={{ fontWeight: 700 }}>Leaderboard</Typography>
      {stats && (
        <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
          Points from winning hands in {plural(stats.gameCount, 'game')} across {plural(stats.sessionCount, 'session')}.
        </Typography>
      )}
      <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, mt: 1 }}>
        {rows.map(m => {
          const s = statOf.get(m.oid);
          return (
            <Box component="li" key={m.oid} sx={{ py: 1.25, borderTop: '1px solid rgba(242,171,164,0.4)' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                {s && (
                  <Typography sx={{ width: '1.5rem', flexShrink: 0, fontWeight: 700, color: 'primary.dark' }}>
                    {1 + ranked.filter(o => o.points > s.points).length}
                  </Typography>
                )}
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography sx={{ overflowWrap: 'anywhere' }}>
                    {nameOf(m)}
                    {m.role === 'owner' && <Typography component="span" sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}> (owner)</Typography>}
                  </Typography>
                  {s && (
                    <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', overflowWrap: 'anywhere' }}>
                      {s.gamesPlayed > 0 ? `${plural(s.wins, 'win')} in ${plural(s.gamesPlayed, 'game')} (${s.winRate}%)` : 'No games yet'}
                      {!!s.bonusPoints && <><br />Includes {signed(s.bonusPoints)} from the owner{s.bonusNote && `: ${s.bonusNote}`}</>}
                    </Typography>
                  )}
                </Box>
                {s && <Typography sx={{ flexShrink: 0, fontWeight: 700, fontSize: '1.125rem', fontVariantNumeric: 'tabular-nums' }}>{s.points} pts</Typography>}
              </Box>
              {isEditing && s && (
                <Box sx={{ display: 'flex', gap: 1, mt: 0.5, ml: '2.25rem' }}>
                  <Button size="small" onClick={() => onAdjustPoints(m, s)} aria-label={`Adjust points for ${nameOf(m)}`}>Adjust points</Button>
                  {m.role !== 'owner' && (
                    <Button size="small" color="error" onClick={() => onRemoveMember(m)} aria-label={`Remove ${nameOf(m)}`}>Remove</Button>
                  )}
                </Box>
              )}
            </Box>
          );
        })}
      </Box>
    </>
  );
}
