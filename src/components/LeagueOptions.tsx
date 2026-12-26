import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { LeagueVisibility, LeagueSessionPermission } from '../../model/league.model';

const PERMISSION_OPTIONS: { value: LeagueSessionPermission; label: string; helper: string }[] = [
  { value: LeagueSessionPermission.OwnerOnly, label: 'Owner only', helper: 'Only you can add sessions to this league.' },
  { value: LeagueSessionPermission.RequiresApproval, label: 'Needs approval', helper: 'Members can propose sessions; you approve or decline them.' },
  { value: LeagueSessionPermission.Open, label: 'Open', helper: 'Any member can add a session, no approval needed.' },
];

interface Props {
  visibility: LeagueVisibility;
  onVisibilityChange: (v: LeagueVisibility) => void;
  sessionPermission: LeagueSessionPermission;
  onSessionPermissionChange: (p: LeagueSessionPermission) => void;
}

/** The choices shared by the create and settings dialogs. */
export default function LeagueOptions({ visibility, onVisibilityChange, sessionPermission, onSessionPermissionChange }: Props) {
  return (
    <>
      <Stack spacing={1}>
        <Typography id="league-visibility" sx={{ fontSize: '0.875rem', fontWeight: 600 }}>Who can join</Typography>
        <ToggleButtonGroup
          value={visibility}
          exclusive
          onChange={(_, v) => v && onVisibilityChange(v)}
          fullWidth
          size="small"
          aria-labelledby="league-visibility"
        >
          <ToggleButton value={LeagueVisibility.Public} sx={{ textTransform: 'none' }}>Public</ToggleButton>
          <ToggleButton value={LeagueVisibility.Private} sx={{ textTransform: 'none' }}>Private</ToggleButton>
        </ToggleButtonGroup>
        <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
          {visibility === LeagueVisibility.Public
            ? 'Anyone can find and join this league.'
            : 'People need a join code or an email invite.'}
        </Typography>
      </Stack>
      <Stack spacing={1}>
        <Typography id="league-permission" sx={{ fontSize: '0.875rem', fontWeight: 600 }}>Who can add sessions</Typography>
        <ToggleButtonGroup
          value={sessionPermission}
          exclusive
          onChange={(_, v) => v && onSessionPermissionChange(v)}
          orientation="vertical"
          fullWidth
          size="small"
          aria-labelledby="league-permission"
        >
          {PERMISSION_OPTIONS.map(opt => (
            <ToggleButton key={opt.value} value={opt.value} sx={{ justifyContent: 'flex-start', textAlign: 'left', textTransform: 'none' }}>
              <span>
                <Typography component="span" sx={{ display: 'block', fontWeight: 600, fontSize: '0.875rem' }}>{opt.label}</Typography>
                <Typography component="span" sx={{ display: 'block', fontSize: '0.8125rem', color: 'text.secondary' }}>{opt.helper}</Typography>
              </span>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
    </>
  );
}
