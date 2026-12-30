/** Change my password (admin and doctors); the admin can also fill in missing website content. */
import { useState } from 'react';
import { changePassword, importContent } from './repo';
import { Btn, Card, Field, Input, PageHead, useUi } from './ui';

export function PasswordCard() {
  const { attempt, toast } = useUi();
  const [f, setF] = useState({ current: '', next: '', again: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async () => {
    if (f.next.length < 8) return toast('The new password needs at least 8 characters.', { error: true });
    if (f.next !== f.again) return toast('The two new passwords are not the same.', { error: true });
    if (await attempt(() => changePassword(f.current, f.next), 'Password changed')) setF({ current: '', next: '', again: '' });
  };
  return (
    <Card title="Change my password">
      <div className="grid max-w-md gap-4">
        <Field label="Current password"><Input type="password" autoComplete="current-password" value={f.current} onChange={set('current')} /></Field>
        <Field label="New password" help="At least 8 characters"><Input type="password" autoComplete="new-password" value={f.next} onChange={set('next')} /></Field>
        <Field label="New password again"><Input type="password" autoComplete="new-password" value={f.again} onChange={set('again')} /></Field>
        <div><Btn onClick={save}>Change password</Btn></div>
      </div>
    </Card>
  );
}

export default function MyAccount({ me }) {
  const { attempt, toast } = useUi();
  return (
    <>
      <PageHead title="My account" sub={me.email} />
      <div className="grid gap-5 lg:grid-cols-2">
        <PasswordCard />
        {me.role === 'admin' && (
          <Card title="Website content">
            <p className="mt-0 text-muted">
              Copies the website’s built-in services, articles, FAQs, packages and clinic details into the database – only what is missing.
              Anything you edited stays as it is, and anything you deleted stays deleted.
            </p>
            <Btn kind="outline" onClick={async () => {
              let added = 0;
              if (await attempt(async () => (added = await importContent()))) toast(added ? `Added ${added} missing item${added === 1 ? '' : 's'}.` : 'Nothing was missing.');
            }}>
              Fill in missing website content
            </Btn>
          </Card>
        )}
      </div>
    </>
  );
}
