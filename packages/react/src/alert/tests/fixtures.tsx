import type { ReactElement } from 'react';
import { Alert } from '../index';

/** Every part, with an id each, actions in both places. */
export function FullAlert({ role }: { readonly role?: 'alert' | 'status' | 'none' }): ReactElement {
  return (
    <Alert.Root id="root" role={role}>
      <Alert.Icon id="icon">
        <svg />
      </Alert.Icon>
      <Alert.Content id="content">
        <Alert.Title id="title">Saved</Alert.Title>
        <Alert.Description id="description">Your changes are stored.</Alert.Description>
        <Alert.Actions id="actions-in">
          <button type="button">Undo</button>
        </Alert.Actions>
      </Alert.Content>
      <Alert.Actions id="actions-end">
        <button type="button">Dismiss</button>
      </Alert.Actions>
    </Alert.Root>
  );
}
