# RISQ — User Guide

## Table of Contents

1. [Logging In](#logging-in)
2. [Dashboard (Homepage)](#dashboard-homepage)
3. [Data Map](#data-map)
   - [Viewing Data](#viewing-data)
   - [Filtering by Risk Score](#filtering-by-risk-score)
   - [Adding a Data Point](#adding-a-data-point-from-the-map)
   - [Viewing and Removing a Data Point](#viewing-and-removing-a-data-point-from-the-map)
4. [Data Table](#data-table)
   - [Switching Dataset](#switching-dataset)
   - [Filtering Data](#filtering-data)
   - [Sorting Data](#sorting-data)
   - [Adding a Data Point](#adding-a-data-point-from-the-table)
   - [Viewing and Removing a Data Point](#viewing-and-removing-a-data-point-from-the-table)
5. [Settings](#settings)
   - [Changing Theme](#changing-theme)
   - [Logging Out](#logging-out)

---

## Logging In

RISQ uses hardware security key (YubiKey) authentication. The login screen is shown automatically when you open the application if no valid session is detected.

**Step 1 — Enter your username**

1. Type your username into the **Username** field.
2. Click the **Login** button. The button is disabled until a username has been entered.

**Step 2 — Authenticate with your YubiKey**

1. You will be prompted with: *"Enter your Security Key, then authenticate"*.
2. Insert your YubiKey into a USB port if it is not already connected.
3. **Touch the gold disc** on your YubiKey. It will automatically fill in a one-time password and submit it.
   - You do not need to type anything or press any button in the browser — touching the key is sufficient.
4. If authentication fails, you will be returned to Step 1. Check that you are using the correct YubiKey for your account and try again.

**Step 3 — Access granted**

Once your credentials are validated, a green success banner is shown briefly before the application loads.

---

## Dashboard (Homepage)

The dashboard is the first screen shown after logging in. It provides a quick overview of the operational picture and acts as a navigation hub.

**Navigation tiles:**

| Tile | Description |
|------|-------------|
| **Data Map** (left) | Shows a live miniature world map. Click anywhere on the tile to go to the full interactive map. |
| **Data Tables** (right) | Displays summary statistics for the current dataset. Click anywhere on the tile to go to the full data table. |

**Friendly Overview** (shown in the Data Tables tile):

- **Friendly Positions Logged** — total number of friendly data points recorded.
- **Average Risk Score** — the mean risk score across all friendly positions, colour-coded:
  - **Red** — High risk (above 0.75)
  - **Amber** — Moderate risk (0.25–0.75)
  - **Green** — Low risk (0.25 and below)
- **Total Friendlies** — combined manpower count across all friendly positions.

**Adversary Overview** (shown in the Data Tables tile):

- **Adversary Positions Logged** — total number of adversary data points recorded.
- **Total Adversaries** — combined manpower count across all adversary positions.

**Settings** — click the gear icon in the top-right corner to open the Settings screen.

---

## Data Map

The Data Map provides a full-screen interactive 3D map of all recorded positions. It updates in real time as new data is added or removed by any connected user.

### Viewing Data

- **Friendly positions** are displayed as coloured circles, ranging from yellow (low risk) through orange to red (high risk). Larger circles indicate a higher risk score.
- **Adversary positions** are displayed as black circles. Larger circles indicate larger unit sizes.
- Use the **Friendly Data** and **Adversary Data** toggles in the top-left panel to show or hide each layer independently.
- The map supports standard interactions: click and drag to pan, scroll to zoom, and right-click and drag to rotate/tilt for 3D terrain.

### Filtering by Risk Score

The slider at the bottom of the screen filters which **friendly** positions are visible on the map.

- Drag the slider **right** (towards 1) to show all positions regardless of risk score.
- Drag the slider **left** (towards 0) to show only higher-risk positions — positions with a risk score below the threshold are hidden.

This filter does not affect the underlying data, only what is displayed on the map.

### Adding a Data Point from the Map

1. Click on any empty area of the map where you want to add a new position.
2. A popup appears with an **Add Data** button — click it.
3. The **Add New Data Point** dialog opens:
   - Select the group: **Friendly** or **Adversary**.
   - Enter a **Unit Size** (the number of personnel; must be at least 1).
   - A small confirmation map shows the exact location you clicked.
4. Click **Add Data** to save the point. Click **Close** to cancel.

### Viewing and Removing a Data Point from the Map

1. Click directly on any circle on the map.
2. A details dialog opens showing:
   - **Data Category** — Friendly or Adversary.
   - **Risk Score** — shown for friendly positions only.
   - **Unit Size** — the manpower value for this position.
   - A small map showing the position's exact location.
3. To delete the point, click the red **Remove Data** button. Click **Close** to dismiss without making changes.

---

## Data Table

The Data Table provides a paginated, sortable, and filterable list of all recorded positions.

### Switching Dataset

Use the **Friendly** and **Adversary** toggle buttons in the left sidebar to switch between viewing friendly and adversary data. Switching dataset resets any active sorting, filtering, and pagination back to the defaults.

### Filtering Data

Two sliders in the left sidebar filter the visible rows:

- **Unit Size filter** — drag right to show all unit sizes; drag left to show only larger units (those with manpower above the threshold). Labels: 0 / 250 / 500 / 750 / 1000+.
- **Risk Score filter** *(friendly data only)* — drag right to show all risk scores; drag left to show only higher-risk positions. Labels: 0 / 0.25 / 0.5 / 0.75 / 1.

> **Note:** Sorting is disabled while any filter is active. A warning banner will appear to indicate this. Click **Clear Filtering** (shown below the sliders when filters are applied) to remove all active filters and re-enable sorting.

### Sorting Data

Click any sortable column header to sort the table by that column:

- **Friendly table:** Size and Risk Score columns are sortable.
- **Adversary table:** Size column is sortable.

Click the same header again to reverse the sort direction. An arrow icon on the header indicates the current direction. To remove sorting, click the **Reset** button that appears in the table header row.

### Adding a Data Point from the Table

1. Click the **Add Data** button at the top of the left sidebar.
2. The **Add New Data Point** dialog opens:
   - Select the group: **Friendly** or **Adversary**.
   - Enter the **Latitude** and **Longitude** of the position manually.
   - Enter a **Unit Size** (must be at least 1).
3. Click **Add Data** to save. Click **Close** to cancel.

### Viewing and Removing a Data Point from the Table

1. Click the **Details** button on any row in the table.
2. A details dialog opens showing the full record:
   - **Risk Score** *(friendly only)*
   - **Size** (manpower)
   - **Latitude** and **Longitude**
3. To delete the point, click the red **Remove Data** button. Click **Close** to dismiss without making changes.

**Pagination:** Use the « (previous) and » (next) buttons, or click a specific page number, to navigate through records. Ten rows are shown per page.

---

## Settings

Access settings by clicking the gear icon on the dashboard (top-right corner) or navigating to the Settings screen directly.

### Changing Theme

Use the **light/dark mode toggle** to switch between:

- **Dark mode** (default) — moon icon.
- **Light mode** — sun icon.

Your preference is saved automatically and will persist across sessions.

### Logging Out

Click the **Logout** button on the Settings screen to end your current session. You will be returned to the login screen. Your data remains saved on the server.
