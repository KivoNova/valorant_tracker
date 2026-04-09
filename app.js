// State
let matches = JSON.parse(localStorage.getItem('valMatches')) || [];
let kdChartInstance = null;

// DOM Elements
const form = document.getElementById('matchForm');
const tableBody = document.querySelector('#matchTable tbody');
const filterSelect = document.getElementById('historyFilter');
const avgKdEl = document.getElementById('avgKd');
const winRateEl = document.getElementById('winRate');
const insightMessage = document.getElementById('insightMessage');

// Default date to today
document.getElementById('date').valueAsDate = new Date();

// Event Listeners
form.addEventListener('submit', handleFormSubmit);
filterSelect.addEventListener('change', renderTable);

function handleFormSubmit(e) {
    e.preventDefault();

    const date = document.getElementById('date').value;
    const kills = parseInt(document.getElementById('kills').value);
    const deaths = parseInt(document.getElementById('deaths').value);
    const assists = parseInt(document.getElementById('assists').value);
    const headshot = parseInt(document.getElementById('headshot').value);
    const acs = parseInt(document.getElementById('acs').value);
    const result = document.getElementById('result').value;

    const kd = (kills / Math.max(1, deaths)).toFixed(2);

    const match = {
        id: Date.now().toString(),
        date,
        kills,
        deaths,
        assists,
        kd: parseFloat(kd),
        headshot,
        acs,
        result
    };

    matches.push(match);
    // Sort matches by date ascending
    matches.sort((a,b) => new Date(a.date) - new Date(b.date));
    
    saveData();
    updateDashboard();
    form.reset();
    document.getElementById('date').valueAsDate = new Date();
}

function deleteMatch(id) {
    matches = matches.filter(m => m.id !== id);
    saveData();
    updateDashboard();
}

function saveData() {
    localStorage.setItem('valMatches', JSON.stringify(matches));
}

function updateDashboard() {
    renderTable();
    updateChart();
    updateStats();
    generateInsights();
}

function renderTable() {
    const filter = filterSelect.value;
    let filteredMatches = matches;
    
    if (filter !== 'all') {
        filteredMatches = matches.filter(m => m.result === filter);
    }

    // Display newest matches first in the table
    const displayMatches = [...filteredMatches].sort((a,b) => new Date(b.date) - new Date(a.date));

    tableBody.innerHTML = '';
    displayMatches.forEach(match => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${match.date}</td>
            <td class="result-${match.result}">${match.result.toUpperCase()}</td>
            <td>${match.kills} / ${match.deaths} / ${match.assists}</td>
            <td>${match.kd.toFixed(2)}</td>
            <td>${match.headshot}%</td>
            <td>${match.acs}</td>
            <td><button class="btn-delete" title="Delete Match" onclick="deleteMatch('${match.id}')">X</button></td>
        `;
        tableBody.appendChild(tr);
    });
}

function updateChart() {
    const ctx = document.getElementById('kdChart').getContext('2d');
    
    if (kdChartInstance) {
        kdChartInstance.destroy();
    }

    // Ensure we show chronological order in the chart
    const labels = matches.map(m => m.date);
    const data = matches.map(m => m.kd);

    kdChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'K/D Ratio',
                data: data,
                borderColor: '#ff4655',
                backgroundColor: 'rgba(255, 70, 85, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: '#ff4655',
                pointBorderColor: '#ece8e1',
                pointRadius: 4,
                pointHoverRadius: 6,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: '#2b333a' },
                    ticks: { color: '#8c9096' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#8c9096' }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#0f1923',
                    titleColor: '#ece8e1',
                    bodyColor: '#ff4655',
                    borderColor: '#2b333a',
                    borderWidth: 1
                }
            }
        }
    });
}

function updateStats() {
    if (matches.length === 0) {
        avgKdEl.textContent = '0.00';
        winRateEl.textContent = '0%';
        return;
    }

    // Average KD calculation over the last 10 games
    const last10 = matches.slice(-10);
    const avgKd = last10.reduce((sum, m) => sum + m.kd, 0) / last10.length;
    avgKdEl.textContent = avgKd.toFixed(2);

    // Win Rate Calculation 
    const wins = matches.filter(m => m.result === 'win').length;
    const winRate = (wins / matches.length) * 100;
    winRateEl.textContent = Math.round(winRate) + '%';
}

function generateInsights() {
    if (matches.length < 3) {
        insightMessage.textContent = 'Log at least 3 matches to unlock AI insights.';
        return;
    }

    const last20 = matches.slice(-20);
    
    // Trend analysis
    let trendMsg = "";
    if (last20.length >= 5) {
        const firstHalf = last20.slice(0, Math.floor(last20.length / 2));
        const secondHalf = last20.slice(Math.floor(last20.length / 2));
        
        const avgKdFirst = firstHalf.reduce((sum, m) => sum + m.kd, 0) / firstHalf.length;
        const avgKdSecond = secondHalf.reduce((sum, m) => sum + m.kd, 0) / secondHalf.length;

        if (avgKdSecond > avgKdFirst + 0.1) {
            trendMsg = "You are visibly improving recently! ";
        } else if (avgKdSecond < avgKdFirst - 0.1) {
            trendMsg = "Your performance has dipped slightly in recent matches. Stay focused! ";
        } else {
            trendMsg = "Your performance is incredibly consistent right now. ";
        }
    }

    // Headshot correlation
    const highHsMatches = matches.filter(m => m.headshot >= 25);
    const lowHsMatches = matches.filter(m => m.headshot < 25);

    let hsMsg = "";
    if (highHsMatches.length > 0 && lowHsMatches.length > 0) {
        const winRateHighHs = highHsMatches.filter(m => m.result === 'win').length / highHsMatches.length;
        const winRateLowHs = lowHsMatches.filter(m => m.result === 'win').length / lowHsMatches.length;

        if (winRateHighHs > winRateLowHs) {
            hsMsg = "Data shows you play significantly better when your headshot % is above 25%. Crosshair placement is key!";
        } else if (winRateLowHs > winRateHighHs) {
            hsMsg = "Interestingly, you win more with lower headshot percentages—you are likely playing smart off-angles or relying on game sense and utility!";
        } else {
            hsMsg = "Your crosshair placement is consistent, focus on positioning and game sense!";
        }
    } else {
        hsMsg = "Try aiming for >25% headshot rate consistently to see if it impacts your win rate!";
    }

    insightMessage.textContent = trendMsg + hsMsg;
}

// Initial render
updateDashboard();
