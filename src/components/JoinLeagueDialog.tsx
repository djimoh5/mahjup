import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import type { League } from '../../model/league.model';
import { leagueService } from '../services/league.service';

interface Props {
  open: boolean;
  onClose: () => void;
  onJoined: (league: League) => void;
}

export default function JoinLeagueDialog({ open, onClose, onJoined }: Props) {
  const [code, setCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');

  function handleClose() {
    if (isJoining) return;
    setCode('');
    setError('');
    onClose();
  }

  async function handleJoin() {
    if (!code.trim()) return;
    setIsJoining(true);
    setError('');
    const { league, error: err } = await leagueService.joinByCode(code.trim());
    setIsJoining(false);
    if (!league) {
      setError(err ?? 'Invalid join code');
      return;
    }
    setCode('');
    onJoined(league);
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle>Join with a Code</DialogTitle>
      <DialogContent>
        <Typography sx={{ color: 'text.secondary', mb: 1 }}>Ask the league owner for their code.</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <TextField
          autoFocus
          label="Join code"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          onKeyDown={e => { if (e.key === 'Enter') handleJoin(); }}
          fullWidth
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={isJoining}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleJoin}
          disabled={isJoining || !code.trim()}
          startIcon={isJoining ? <CircularProgress size={16} /> : undefined}
        >
          Join
        </Button>
      </DialogActions>
    </Dialog>
  );
}
