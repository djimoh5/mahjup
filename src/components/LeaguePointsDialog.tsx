import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { LeagueMemberStat } from '../../model/league.model';
import { leagueService } from '../services/league.service';

interface Props {
  leagueId: string;
  name: string;
  stat: LeagueMemberStat;
  onClose: () => void;
  onSaved: () => void;
}

/** Owner only. Adds to or takes away from the points a player won in games. */
export default function LeaguePointsDialog({ leagueId, name, stat, onClose, onSaved }: Props) {
  const [bonus, setBonus] = useState(String(stat.bonusPoints ?? 0));
  const [note, setNote] = useState(stat.bonusNote ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const earned = stat.points - (stat.bonusPoints ?? 0);
  const amount = bonus.trim() === '' ? 0 : Number(bonus);
  const isValid = Number.isInteger(amount) && Math.abs(amount) <= 100000;

  async function handleSave() {
    setIsSaving(true);
    setError('');
    const { error: err } = await leagueService.adjustPoints(leagueId, stat.userId, amount, note.trim());
    setIsSaving(false);
    if (err) setError(err);
    else onSaved();
  }

  return (
    <Dialog open onClose={isSaving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Adjust points for {name}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Points to add"
            type="number"
            value={bonus}
            onChange={e => setBonus(e.target.value)}
            error={!isValid}
            helperText={isValid ? 'Use a minus sign to take points away. 0 removes the adjustment.' : 'Enter a whole number.'}
            fullWidth
            autoFocus
          />
          <TextField
            label="Reason (optional)"
            value={note}
            onChange={e => setNote(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            helperText="Everyone in the league can see this."
            fullWidth
          />
          <Typography>
            {earned} from games, <strong>{isValid ? earned + amount : earned} total</strong>
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSaving}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={isSaving || !isValid}>{isSaving ? 'Saving…' : 'Save'}</Button>
      </DialogActions>
    </Dialog>
  );
}
