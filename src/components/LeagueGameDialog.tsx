import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { GameRecord, PlayerHand } from '../../model/game.model';
import type { LeagueGame } from '../../model/league.model';
import { gameService } from '../services/game.service';
import { leagueService } from '../services/league.service';
import { winningScore } from '../utils/score';
import HandSelect from './HandSelect';

type Result = Pick<PlayerHand, 'category' | 'hand' | 'variant' | 'jokers'> & { winnerId: string; score: string };

function resultFor(player?: PlayerHand): Result {
  return {
    winnerId: player?.userId ?? '',
    category: player?.category ?? '',
    hand: player?.hand ?? '',
    variant: player?.variant,
    jokers: player?.jokers ?? 0,
    score: String(player ? (player.isWinner ? player.score : winningScore(player.category, player.hand, player.jokers)) : 0),
  };
}

interface Props {
  leagueId: string;
  game: LeagueGame;
  onClose: () => void;
  onSaved: (record: GameRecord) => void;
}

/** Owner only. Corrects who won a game, with what, and for how many points. */
export default function LeagueGameDialog({ leagueId, game, onClose, onSaved }: Props) {
  const [record, setRecord] = useState<GameRecord | null>(null);
  const [result, setResult] = useState<Result>(() => resultFor());
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    gameService.getRecord(game.oid).then(({ record: loaded, error: err }) => {
      if (!loaded) {
        setError(err ?? 'Failed to load game');
        return;
      }
      setRecord(loaded);
      setResult(resultFor(loaded.players.find(p => p.isWinner)));
    });
  }, [game.oid]);

  /** Any change to the hand resets the points to what that hand is worth */
  function changeHand(patch: Partial<Result>) {
    setResult(prev => {
      const next = { ...prev, ...patch };
      return { ...next, score: String(winningScore(next.category, next.hand, next.jokers)) };
    });
  }

  const score = Number(result.score);
  const isValid = !result.winnerId || (result.score.trim() !== '' && Number.isInteger(score) && score >= 0 && score <= 10000);

  async function handleSave() {
    setIsSaving(true);
    setError('');
    const { record: saved, error: err } = await leagueService.updateGame(leagueId, game.oid, { ...result, winnerId: result.winnerId || null, score });
    setIsSaving(false);
    if (saved) onSaved(saved);
    else setError(err ?? 'Failed to save game');
  }

  return (
    <Dialog open onClose={isSaving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Edit game</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {!record && !error && <Box sx={{ textAlign: 'center' }}><CircularProgress size={24} /></Box>}
          {record && (
            <>
              <TextField
                select
                label="Winner"
                value={result.winnerId}
                onChange={e => setResult(resultFor(record.players.find(p => p.userId === e.target.value)))}
                slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
                fullWidth
              >
                <MenuItem value="">No winner</MenuItem>
                {game.players.map(p => <MenuItem key={p.userId} value={p.userId}>{p.name}</MenuItem>)}
              </TextField>
              {result.winnerId && (
                <>
                  <Box>
                    <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', mb: 0.5 }}>Winning hand</Typography>
                    <HandSelect
                      category={result.category}
                      hand={result.hand}
                      variant={result.variant}
                      onChange={(category, hand, _value, variant, photo) => changeHand({ category, hand, variant, ...(category === 'SINGLES AND PAIRS' ? { jokers: 0 } : photo ? { jokers: photo.jokers } : {}) })}
                      fullWidth
                    />
                  </Box>
                  <Stack direction="row" spacing={2}>
                    <TextField
                      select
                      label="Jokers"
                      value={result.jokers}
                      disabled={result.category === 'SINGLES AND PAIRS'}
                      onChange={e => changeHand({ jokers: Number(e.target.value) })}
                      fullWidth
                    >
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                    </TextField>
                    <TextField
                      label="Points"
                      type="number"
                      value={result.score}
                      onChange={e => setResult(prev => ({ ...prev, score: e.target.value }))}
                      error={!isValid}
                      fullWidth
                    />
                  </Stack>
                </>
              )}
              <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
                This changes the game itself, so it also updates each player's tracker and statistics.
              </Typography>
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSaving}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={!record || isSaving || !isValid}>{isSaving ? 'Saving…' : 'Save'}</Button>
      </DialogActions>
    </Dialog>
  );
}
