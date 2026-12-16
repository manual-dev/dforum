function Greeting({ name }) {
  return <strong>{name}</strong>
}

export default function Fixture() {
  return (
    <>
      <h1 className='title'>one &lt; two</h1>
      <Greeting name='friend & neighbor' />
    </>
  )
}
