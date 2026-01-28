import { Icon, Label, NativeTabs } from 'expo-router/unstable-native-tabs';
import React from 'react';

export default function TabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Icon sf="list.bullet.circle.fill" drawable="format-list-bulleted" />
        <Label>Reminders</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="completed">
        <Icon sf="checkmark.circle.fill" drawable="check-circle" />
        <Label>Completed</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <Icon sf="gear" drawable="settings" />
        <Label>Settings</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
