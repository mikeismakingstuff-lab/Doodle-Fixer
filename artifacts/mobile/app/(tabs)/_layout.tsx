/**
 * Once Upon a Doodle is a single-screen experience — no tabs, no visible chrome.
 * This layout is a transparent passthrough that renders the active child route.
 */
import { Slot } from 'expo-router';

export default function AppLayout() {
  return <Slot />;
}
