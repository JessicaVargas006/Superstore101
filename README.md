# 📊 Notebook Data Explorer

A production-ready single-page application for exploring data from Jupyter notebooks, CSV files, or pasted data. Built with pure HTML/CSS/JavaScript for instant deployment to any static hosting service.

## ✨ Features

- **Multiple Data Sources**: Upload `.ipynb` notebooks, CSV/XLSX files, paste data, or load sample data
- **Smart Type Inference**: Automatically detects numeric, categorical, date, and text columns
- **Interactive Filtering**: Multi-select categorical, range numeric, date pickers, and text search
- **5 Chart Types**: Histogram, Bar (Top-K), Scatter, Box Plot, and Correlation Heatmap
- **Sortable Table**: Paginated, searchable data table with CSV export
- **Dark/Light Theme**: Toggle between themes with persistent preferences
- **State Persistence**: Filters and chart selections saved to localStorage
- **No Backend Required**: Runs entirely in the browser via `file://` protocol

---

## 🚀 Quickstart (Local)

1. **Download** this folder to your computer
2. **Double-click** `index.html` to open in your browser
3. **Load Data**:
   - Click **Load Sample** for an instant demo with Superstore data
   - Click **Upload Notebook** to use `J_Vargas_&_C_Zheng_Assignment3.ipynb`
   - Click **Upload CSV/XLSX** for your own data files
   - Click **Paste CSV** to paste data directly from clipboard
4. **Explore**:
   - Use **Filters** (left sidebar) to refine data
   - Select **Chart Types** (Histogram, Bar, Scatter, Box, Correlation)
   - **Sort & Search** the data table
   - **Download** filtered CSV or chart PNG

---

## 📓 Using Jupyter Notebooks as Source

### Upload Your Notebook

1. Click **Upload Notebook (.ipynb)** in the Source section
2. Select `J_Vargas_&_C_Zheng_Assignment3.ipynb` or any other notebook
3. The app will scan for tables in:
   - **Output cells**: HTML tables from DataFrame displays
   - **Markdown cells**: GitHub-style markdown tables
   - **Code cells**: References to `pd.read_csv()` or `pd.read_excel()`

### If External Files Are Referenced

If your notebook code contains:
```python
df = pd.read_csv('Sample-Superstore.csv')
```

The app will detect this reference. You should then:
1. Upload the referenced CSV/XLSX file using **Upload CSV/XLSX**
2. The app will match files by name automatically

### Multiple Tables

If multiple tables are found in the notebook:
- A **Table Selector** will appear showing each table's name and dimensions
- Click on a table to select it, then click **Load Data**

---

## 🛠️ Troubleshooting

### No Tables Found from Notebook
- Try uploading the data file directly as CSV/XLSX
- Ensure your notebook has executed cells with table outputs

### Charts Show "No numeric columns"
- Check the **Data Dictionary** in the Overview section
- Verify columns are being inferred as `numeric` type
- Some columns may need cleaning (remove commas, currency symbols, etc.)

### Large Files (>50k rows)
- You'll be prompted to sample to 50,000 rows for better performance
- Click OK to sample, or Cancel to load all rows (may be slow)

### Filters Not Working
- Ensure data is loaded successfully (check Overview section)
- Click **Reset All** filters to clear and start fresh
- For numeric filters, ensure min ≤ max

---

## 🌐 Deploy to Netlify (Recommended)

### Option A: Drag & Drop (Easiest - 2 minutes)

1. **Prepare Files**:
   - Create a ZIP file of the entire project folder
   - Include: `index.html`, `styles.css`, all `.js` files

2. **Deploy**:
   - Go to [https://app.netlify.com](https://app.netlify.com)
   - Click **Add new site** → **Deploy manually**
   - Drag & drop your ZIP file (or the entire folder)
   - Wait ~30 seconds for deployment

3. **Done!**:
   - Copy the provided URL (e.g., `https://random-name-123.netlify.app`)
   - Share with anyone!

### Option B: Connect to GitHub (Recommended for updates)

1. **Push to GitHub**:
   ```bash
   cd notebook-data-explorer
   git init
   git add .
   git commit -m "Initial commit: Notebook Data Explorer"
   git branch -M main
   git remote add origin https://github.com/JessicaVargas006/notebook-data-explorer.git
   git push -u origin main
   ```

2. **Connect to Netlify**:
   - Go to [Netlify](https://app.netlify.com)
   - Click **Add new site** → **Import an existing project**
   - Choose **GitHub** and authorize
   - Select your `notebook-data-explorer` repository

3. **Configure Build Settings**:
   - **Build command**: (leave empty)
   - **Publish directory**: `/` (or `.` for repo root)
   - Click **Deploy site**

4. **Update Anytime**:
   ```bash
   git add .
   git commit -m "Updated features"
   git push
   ```
   - Netlify will auto-deploy on every push!

5. **Custom Domain** (Optional):
   - In Netlify dashboard: **Domain settings** → **Add custom domain**
   - Follow DNS instructions

### Optional: `netlify.toml`

Already included in this project for optimal configuration:
```toml
[build]
  publish = "/"

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "SAMEORIGIN"
    X-Content-Type-Options = "nosniff"
```

---

## 🌐 Deploy to GitHub Pages

### Step 1: Push to GitHub

```bash
cd notebook-data-explorer
git init
git add .
git commit -m "Initial commit: Notebook Data Explorer"
git branch -M main
git remote add origin https://github.com/JessicaVargas006/notebook-data-explorer.git
git push -u origin main
```

### Step 2: Enable GitHub Pages

1. Go to your repository on GitHub: `https://github.com/JessicaVargas006/notebook-data-explorer`
2. Click **Settings** → **Pages** (in left sidebar)
3. Under **Source**:
   - Select **Deploy from a branch**
   - Branch: `main`
   - Folder: `/ (root)`
4. Click **Save**
5. Wait 1-2 minutes for the build
6. Your site will be live at: `https://jessicavargas006.github.io/notebook-data-explorer/`

### Alternative: Use `/docs` Folder

If you prefer to keep source files separate:

1. Create a `docs/` folder and move all HTML/CSS/JS files there
2. Commit and push:
   ```bash
   mkdir docs
   mv *.html *.css *.js docs/
   git add .
   git commit -m "Moved files to docs folder"
   git push
   ```
3. In GitHub Settings → Pages:
   - Folder: `/docs`
   - Click Save

---

## 📦 What's Included

```
notebook-data-explorer/
├── index.html              # Main app structure & layout
├── styles.css              # Dark/light theme, responsive design
├── app-utils.js            # Utilities (download, correlation, pagination)
├── app-core.js             # State management, parsing, type inference
├── app-core-ui.js          # UI rendering (filters, overview, charts)
├── app-charts.js           # Chart.js renderers (5 chart types)
├── app-table.js            # Table rendering, sorting, pagination
├── netlify.toml            # Netlify configuration (optional)
└── README.md               # This file
```

---

## 🎯 Technical Stack

- **Pure HTML/CSS/JavaScript** (ES6+)
- **No frameworks** or build tools required
- **CDN Libraries**:
  - [Papa Parse](https://www.papaparse.com/) - CSV parsing
  - [Chart.js](https://www.chartjs.org/) - Interactive charts
  - [Day.js](https://day.js.org/) - Date parsing

---

## 🔧 Development Notes

### Adding New Chart Types

1. Add a new chart function in `app-charts.js`:
   ```javascript
   function renderMyChart({ rows, col, canvas }) {
     // Chart.js configuration
   }
   ```

2. Add a tab button in `index.html`:
   ```html
   <button class="chart-tab" data-chart="mychart">My Chart</button>
   ```

3. Add a case in `renderCurrentChart()` in `app-core-ui.js`

### Customizing Themes

Edit CSS variables in `styles.css`:
```css
:root {
  --bg-primary: #0f1419;
  --accent-primary: #3b82f6;
  /* ... */
}
```

### State Persistence

App state is saved to `localStorage` with key `app`:
- Current chart type
- Page size preference
- Theme preference

---

## 📄 License

This project is provided as-is for educational and commercial use.

---

## 🙋 Support

For issues or questions:
- Check the **Troubleshooting** section above
- Verify your data has a header row
- Ensure your browser supports modern JavaScript (Chrome, Firefox, Safari, Edge)

---

## 🎉 Credits

Built following Vibe Coding patterns from [drlee.io](https://drlee.io):
- [Build production-ready apps in 10 minutes](https://drlee.io/build-production-ready-apps-in-10-minutes-using-windsurfs-ai-powered-ide-7583ffd4f706)
- [Getting started with Vibe Coding](https://drlee.io/getting-started-with-vibe-coding-build-ai-powered-apps-with-windsurf-3a0fe0dd3b4d)

---

**Ready to explore your data? Double-click `index.html` and get started!** 🚀
