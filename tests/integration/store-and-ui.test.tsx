import '@testing-library/jest-dom/vitest';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { DashboardApp } from '@/dashboard/DashboardApp';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import { createDefaultState } from '@/stores/defaults';
import { clearPersistedState, STORAGE_KEY } from '@/storage/chromeStorage';

describe('Tabscape Store & Dashboard Integration', () => {
  beforeEach(async () => {
    await clearPersistedState();
    const defaults = createDefaultState();
    defaults.onboardingCompleted = true;
    useTabscapeStore.setState({
      ...defaults,
      hydrated: true,
      activeNav: 'home',
      tabExperienceMode: 'immersive',
      editMode: false,
      settingsOpen: false,
      commandPaletteOpen: false,
      toasts: [],
    });
  });

  it('recovers gracefully from corrupted persisted JSON', async () => {
    localStorage.setItem(STORAGE_KEY, '{corrupted json!!!');
    await useTabscapeStore.getState().hydrate();
    const state = useTabscapeStore.getState();
    expect(state.hydrated).toBe(true);
    expect(state.spaces.length).toBeGreaterThanOrEqual(6);
    expect(state.activeSpaceId).toBe('space_personal');
  });

  it('supports Spaces CRUD, duplication, and instant switching', () => {
    const store = useTabscapeStore.getState();
    const newId = store.createSpace('Design Lab', '🎨', '#EC4899', 'retro-pop');
    expect(useTabscapeStore.getState().activeSpaceId).toBe(newId);

    const dupId = useTabscapeStore.getState().duplicateSpace(newId);
    expect(dupId).toBeTruthy();

    useTabscapeStore.getState().renameSpace(newId, 'Brand Studio');
    expect(
      useTabscapeStore.getState().spaces.find((s) => s.id === newId)?.name
    ).toBe('Brand Studio');

    useTabscapeStore.getState().deleteSpace(dupId!);
    expect(
      useTabscapeStore.getState().spaces.some((s) => s.id === dupId)
    ).toBe(false);
  });

  it('supports Edit Mode Undo, Redo, and Cancel rollback', () => {
    const store = useTabscapeStore.getState();
    store.enterEditMode();
    const initialRadius =
      useTabscapeStore
        .getState()
        .spaces.find((s) => s.id === 'space_personal')!.appearance.widgetRadius;

    useTabscapeStore.getState().updateAppearance({ widgetRadius: 12 });
    expect(
      useTabscapeStore
        .getState()
        .spaces.find((s) => s.id === 'space_personal')!.appearance.widgetRadius
    ).toBe(12);

    useTabscapeStore.getState().undoEdit();
    expect(
      useTabscapeStore
        .getState()
        .spaces.find((s) => s.id === 'space_personal')!.appearance.widgetRadius
    ).toBe(initialRadius);

    useTabscapeStore.getState().redoEdit();
    expect(
      useTabscapeStore
        .getState()
        .spaces.find((s) => s.id === 'space_personal')!.appearance.widgetRadius
    ).toBe(12);

    useTabscapeStore.getState().cancelEditMode();
    expect(
      useTabscapeStore
        .getState()
        .spaces.find((s) => s.id === 'space_personal')!.appearance.widgetRadius
    ).toBe(initialRadius);
  });

  it('renders DashboardApp in Immersive mode, switches to Workspace, and opens Command Palette (no Zen mode)', async () => {
    render(<DashboardApp />);

    expect(screen.getByTestId('tabscape-root')).toBeInTheDocument();
    expect(screen.queryByTestId('dynamic-capsule')).not.toBeInTheDocument();
    expect(screen.getByTestId('edge-navigation-root')).toBeInTheDocument();
    expect(screen.getByTestId('edge-nav-dock')).toBeInTheDocument();
    expect(screen.getByTestId('edge-nav-hotzone-left')).toBeInTheDocument();
    expect(screen.getByTestId('edge-nav-hotzone-right')).toBeInTheDocument();
    expect(screen.getByTestId('nav-category-trigger-spaces')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('nav-category-trigger-productivity')).toHaveAttribute('aria-expanded', 'false');
    // Accordion opens one category at a time
    fireEvent.click(screen.getByTestId('nav-category-trigger-productivity'));
    expect(screen.getByTestId('nav-category-trigger-productivity')).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByTestId('nav-category-trigger-appearance'));
    expect(screen.getByTestId('nav-category-trigger-appearance')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('nav-category-trigger-productivity')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('immersive-home')).toBeInTheDocument();
    expect(screen.getByTestId('digital-clock')).toBeInTheDocument();
    expect(screen.getByTestId('greeting-banner')).toBeInTheDocument();
    expect(screen.getByTestId('smart-search-bar')).toBeInTheDocument();
    expect(screen.getByTestId('quick-apps')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /zen mode/i })).not.toBeInTheDocument();

    // Switch to Productivity Workspace mode -> WidgetGrid mounts cleanly
    await act(async () => {
      useTabscapeStore.getState().setExperienceMode('productivity');
    });
    expect(screen.getByTestId('widget-grid')).toBeInTheDocument();

    // Open Command Palette via Ctrl+K
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByRole('dialog', { name: /command palette/i })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByLabelText(/command palette search/i), { key: 'Escape' });
  });

  it('defaults fresh installs to Dark Midnight and keeps Appearance independent of theme presets', async () => {
    render(<DashboardApp />);
    expect(screen.getByTestId('tabscape-root')).toHaveAttribute('data-theme-id', 'midnight');
    expect(document.documentElement.dataset.scheme).toBe('dark');

    // Switching to Color Splash while in Dark MUST stay Dark!
    await act(async () => {
      useTabscapeStore.getState().applyTheme('color-splash');
    });
    expect(screen.getByTestId('tabscape-root')).toHaveAttribute('data-theme-id', 'color-splash');
    expect(document.documentElement.dataset.scheme).toBe('dark');

    // Explicitly selecting Light -> switches to Light, then switching to Midnight stays Light!
    await act(async () => {
      useTabscapeStore.getState().updateAppearance({ appearanceMode: 'light', colorScheme: 'light' });
    });
    expect(document.documentElement.dataset.scheme).toBe('light');

    await act(async () => {
      useTabscapeStore.getState().applyTheme('midnight');
    });
    expect(screen.getByTestId('tabscape-root')).toHaveAttribute('data-theme-id', 'midnight');
    expect(document.documentElement.dataset.scheme).toBe('light');
  });
});
