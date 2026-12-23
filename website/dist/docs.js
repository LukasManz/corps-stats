fetch('/api/v1/finals/2026')
  .then(response => {
    if (!response.ok) throw new Error('HTTP ' + response.status)
    return response.json()
  })
  .then(data => {
    document.getElementById('preview').textContent = JSON.stringify(data, null, 2)
  })
  .catch(() => {
    document.getElementById('preview').textContent = 'Preview unavailable.'
  })
