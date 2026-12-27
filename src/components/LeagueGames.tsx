import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import type { LeagueGame, LeagueSessionGames } from '../../model/league.model';
import { formatSessionDate } from '../utils/session';
import { HandText } from './HandSelect';
import { TrophyIcon } from './icons/Icons';

const PAGE_SIZE = 5;

function GameSummary({ game, onEdit }: { game: LeagueGame; onEdit?: () => void }) {
  return (
    <Box component="li" sx={{ py: 1, borderTop: '1px solid rgba(242,171,164,0.4)' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 2 }}>
        {game.winner ? (
          <>
            <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
              <TrophyIcon filled aria-label="Winner:" role="img" style={{ width: '0.875rem', height: '0.875rem', color: '#c9920a', marginRight: '0.375rem', verticalAlign: '-0.1em' }} />
              {game.winner.name}
            </Typography>
            <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
              {game.winner.hand
                ? <HandText category={game.winner.category} hand={game.winner.hand} variant={game.winner.variant} />
                : 'Hand not recorded'}
              {game.winner.score > 0 && <Typography component="span" sx={{ ml: 1.5, fontSize: '0.875rem', fontWeight: 600, color: 'text.primary' }}>{game.winner.score} pts</Typography>}
            </Typography>
          </>
        ) : (
          <Typography sx={{ color: 'text.secondary' }}>No winner</Typography>
        )}
      </Box>
      <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', overflowWrap: 'anywhere' }}>
        Players: {game.players.map(p => p.name).join(', ')}
      </Typography>
      {onEdit && <Button size="small" onClick={onEdit} sx={{ ml: -0.625 }}>Edit game</Button>}
    </Box>
  );
}

interface Props {
  sessions: LeagueSessionGames[];
  isEditing: boolean;
  onEditGame: (game: LeagueGame) => void;
  onRemoveSession: (session: LeagueSessionGames) => void;
}

/** Every game in a league, newest session first: who played, who won and with what. */
export default function LeagueGames({ sessions, isEditing, onEditGame, onRemoveSession }: Props) {
  const [visible, setVisible] = useState(PAGE_SIZE);

  if (sessions.length === 0) {
    return (
      <Typography sx={{ mt: 0.5, fontSize: '0.875rem', color: 'text.secondary' }}>
        No games yet. They show up here once a session is added.
      </Typography>
    );
  }

  return (
    <>
      {sessions.slice(0, visible).map(s => (
        <Box key={s.sessionId} component="section" sx={{ mt: 2 }}>
          <Typography component="h4" sx={{ fontSize: '0.9375rem', fontWeight: 600, mb: 0.75 }}>
            {s.title || formatSessionDate(s.dateTime)}
            {s.title && <Typography component="span" sx={{ fontSize: '0.8125rem', color: 'text.secondary', ml: 1 }}>{formatSessionDate(s.dateTime)}</Typography>}
            {isEditing && <Button size="small" color="error" onClick={() => onRemoveSession(s)} sx={{ ml: 1 }}>Remove session</Button>}
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
            {s.games.map(g => <GameSummary key={g.oid} game={g} onEdit={isEditing ? () => onEditGame(g) : undefined} />)}
          </Box>
        </Box>
      ))}
      {sessions.length > visible && (
        <Button size="small" onClick={() => setVisible(v => v + PAGE_SIZE)} sx={{ mt: 1 }}>Show older sessions</Button>
      )}
    </>
  );
}
