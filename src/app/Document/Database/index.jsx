import getSqliteVersion from './sqliteVersion.sql'

export default function Database() {
  const { version } = getSqliteVersion()

  return (
    <>
      <h1>database</h1>
      <p>sqlite version: {version}</p>
    </>
  )
}
