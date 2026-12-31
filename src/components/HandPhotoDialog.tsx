import { useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { gameService } from '../services/game.service';
import { HAND_SIZE, matchHands, type HandMatch, type HandPhotoMatches } from '../utils/handMatch';
import { preparePhoto } from '../utils/photo';
import { HandText, type PhotoDetails } from './HandSelect';

interface Props {
  askIfWon: boolean;
  onClose: () => void;
  onPick: (match: HandMatch, photo: PhotoDetails) => void;
  onPickManually: () => void;
}

/** Reads a photo of a hand and suggests hands from the card. Nothing is filled in until one is tapped. */
export default function HandPhotoDialog({ askIfWon, onClose, onPick, onPickManually }: Props) {
  const [isReading, setIsReading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<HandPhotoMatches | null>(null);
  const [jokers, setJokers] = useState(0);
  const [showOthers, setShowOthers] = useState(false);
  /** An exact hand that was confirmed, while we ask whether it won */
  const [exactMatch, setExactMatch] = useState<HandMatch | null>(null);
  const hasCamera = useMediaQuery('(pointer: coarse)');
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsReading(true);
    setError('');
    setResult(null);
    try {
      const photo = await preparePhoto(file).catch(() => null);
      if (!photo) {
        setError('That file can\'t be opened as a photo. Try a JPG or PNG.');
        return;
      }
      const { reading, error: err } = await gameService.readHandPhoto(photo);
      if (!reading) {
        setError(err ?? 'Failed to read photo');
        return;
      }
      const matches = matchHands(reading);
      setResult(matches);
      setJokers(matches.jokers);
      setShowOthers(false);
    } finally {
      setIsReading(false);
    }
  }

  const isFinished = result?.matches[0]?.tilesMatched === HAND_SIZE;
  const sureMatch = result?.isSure && !showOthers ? result.matches[0] : null;

  function finish(match: HandMatch, won: boolean) {
    onPick(match, { jokers: match.category === 'SINGLES AND PAIRS' ? 0 : jokers, won });
  }

  function pick(match: HandMatch) {
    if (askIfWon && match.tilesMatched === HAND_SIZE) setExactMatch(match);
    else finish(match, false);
  }

  const jokerSelect = (label: string) => (
    <TextField select size="small" label={label} value={jokers} onChange={e => setJokers(Number(e.target.value))}>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => <MenuItem key={n} value={n}>{n}</MenuItem>)}
    </TextField>
  );

  if (exactMatch) {
    return (
      <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
        <DialogTitle>Did this hand win?</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Box><HandText category={exactMatch.category} hand={exactMatch.hand} variant={exactMatch.variant} /></Box>
            <Typography sx={{ color: 'text.secondary' }}>All 14 tiles match, so it's a complete hand.</Typography>
            <Button variant="contained" onClick={() => finish(exactMatch, true)}>Yes, it won</Button>
            <Button variant="outlined" onClick={() => finish(exactMatch, false)}>No</Button>
          </Stack>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{sureMatch ? 'Is this your hand?' : result ? 'Which hand is it?' : 'Find a hand from a photo'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}

          {isReading && (
            <Stack spacing={1} sx={{ alignItems: 'center', py: 2 }}>
              <CircularProgress size={28} />
              <Typography sx={{ color: 'text.secondary' }}>Reading your tiles…</Typography>
            </Stack>
          )}

          {!isReading && !result && (
            <Typography sx={{ color: 'text.secondary' }}>
              Lay out all of the hand's tiles face up, not overlapping, and fill the photo with them. Photos are sent to Google to be read, and MahjUp doesn't keep them.
            </Typography>
          )}

          {!isReading && sureMatch && (
            <>
              <Box sx={{ p: 1.5, border: '1px solid', borderColor: 'primary.main', borderRadius: 1 }}>
                <Box sx={{ fontSize: '1.125rem' }}><HandText category={sureMatch.category} hand={sureMatch.hand} variant={sureMatch.variant} /></Box>
                <Typography component="span" sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{sureMatch.category}</Typography>
              </Box>
              {sureMatch.category !== 'SINGLES AND PAIRS' && (
                <>
                  <Typography>Was this your number of jokers?</Typography>
                  {jokerSelect('Jokers')}
                </>
              )}
              <Button variant="contained" onClick={() => pick(sureMatch)}>Yes, that's it</Button>
              <Button onClick={() => setShowOthers(true)}>No, show other hands</Button>
            </>
          )}

          {!isReading && result && !sureMatch && (
            <>
              <Typography sx={{ color: 'text.secondary' }}>
                {isFinished ? 'Best match first. Tap the right one.' : 'This doesn\'t look like a finished hand. These are the closest.'}
              </Typography>
              {jokerSelect('Jokers in the photo')}
              <Stack spacing={1}>
                {result.matches.map(match => (
                  <ButtonBase
                    key={`${match.category}|${match.hand}`}
                    onClick={() => pick(match)}
                    sx={{ display: 'block', textAlign: 'left', width: '100%', p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 1, '&:hover': { borderColor: 'primary.main' } }}
                  >
                    <Box><HandText category={match.category} hand={match.hand} variant={match.variant} /></Box>
                    <Typography component="span" sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                      {match.category} · {match.tilesMatched === HAND_SIZE ? 'all 14 tiles match' : `${match.tilesMatched} of 14 tiles match`}
                    </Typography>
                  </ButtonBase>
                ))}
              </Stack>
            </>
          )}

          {!isReading && !sureMatch && (
            <Stack direction="row" spacing={1}>
              {hasCamera && <Button variant={result ? 'outlined' : 'contained'} onClick={() => cameraInput.current?.click()} fullWidth>{result ? 'Retake' : 'Take photo'}</Button>}
              <Button variant={result || hasCamera ? 'outlined' : 'contained'} onClick={() => fileInput.current?.click()} fullWidth>Choose photo</Button>
            </Stack>
          )}
        </Stack>
        <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={handleFile} />
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={handleFile} data-testid="hand-photo-file" />
      </DialogContent>
      <DialogActions>
        {!sureMatch && <Button onClick={onPickManually}>{result ? 'None of these' : 'Pick from the card'}</Button>}
        <Button onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}
