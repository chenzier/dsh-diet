export async function request(options = {}, params = '', format = 'json') {
  const response = await fetch(`./api/dsh-diet${params}`, {
    ...options, headers: { 'x-dsh-diet': '1', ...options.headers },
  });
  if (!response.ok) throw new Error(response.status === 422 || response.status === 400 ? 'invalid' : 'unavailable');
  return response[format]();
}

export const post = change => request({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(change) });
export const asset = (name, options = {}, format) => request(options, `?${new URLSearchParams({ asset: name })}`, format);
