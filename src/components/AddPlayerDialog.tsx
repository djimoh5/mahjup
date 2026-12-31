import { useState } from 'react';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { authid } from '../../model/id.model';
import type { UserSummary } from '../../model/user.model';
import { authService } from '../services/auth.service';
import { resolveDisplayName } from '../utils/user';

interface Props {
  usersMap: Record<string, UserSummary>;
  onClose: () => void;
  onAdded: (user: UserSummary) => void;
}

/** Adds a player to pick from: by email invite, or by name alone if they have no email. */
export default function AddPlayerDialog({ usersMap, onClose, onAdded }: Props) {
  const [byName, setByName] = useState(false);
  const [value, setValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  function switchMode() {
    setByName(prev => !prev);
    setValue('');
    setError('');
  }

  async function addByName(name: string) {
    const isTaken = Object.keys(usersMap).some(oid => resolveDisplayName(oid, usersMap).toLowerCase() === name.toLowerCase());
    if (isTaken) return { user: null, error: `${name} is already in your player list. If this is someone else, add a last name or initial.` };
    return authService.addGuest(name);
  }

  async function inviteByEmail(email: string) {
    const { oid, error: err } = await authService.invite(email);
    return { user: oid ? { oid: oid as authid, username: email } : null, error: err };
  }

  async function handleConfirm() {
    const entered = value.trim().replace(/\s+/g, ' ');
    if (!entered || isSaving) return;
    setIsSaving(true);
    setError('');
    const { user, error: err } = await (byName ? addByName(entered) : inviteByEmail(entered));
    setIsSaving(false);
    if (user) onAdded(user);
    else setError(err ?? 'Failed to add player');
  }

  return (
    <Dialog open onClose={isSaving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{byName ? 'Add a player by name' : 'Invite new player'}</DialogTitle>
      <DialogContent>
        <TextField
          key={byName ? 'name' : 'email'}
          autoFocus
          label={byName ? 'Name' : 'Email address'}
          type={byName ? 'text' : 'email'}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleConfirm(); }}
          error={!!error}
          helperText={error || ' '}
          slotProps={{ htmlInput: { maxLength: byName ? 50 : undefined } }}
          fullWidth
          sx={{ mt: 1 }}
        />
        {byName && (
          <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary', mb: 1 }}>
            You can track their hands and wins, but they won't get an invite or be able to sign in.
          </Typography>
        )}
        <Link component="button" type="button" onClick={switchMode} disabled={isSaving} sx={{ fontSize: '0.875rem', textAlign: 'left' }}>
          {byName ? 'Have their email? Send an invite instead' : 'No email? Add them by name instead'}
        </Link>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSaving}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleConfirm}
          disabled={isSaving || !value.trim()}
          startIcon={isSaving ? <CircularProgress size={16} /> : undefined}
        >
          {byName ? 'Add Player' : 'Send Invite'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
