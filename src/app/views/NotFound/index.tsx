import { getContext } from '#context'

export const route = '/*'

export default () => {
  getContext().response.statusCode = 404

  return (
    <>
      <h1>page not found</h1>
      <p>there is no page at this address.</p>
      <p>
        <a href='/'>return to dforum</a>
      </p>
    </>
  )
}
