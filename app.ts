import express from 'express'
import { pool } from './dataBase/connectionPostgresSQL'
import { body, validationResult } from 'express-validator'
import { Request, Response } from 'express'

interface Book {
    name: string,
    author: string,
    publicationyear: number

}
const app = express()
app.use(express.json())

const getAllPendingBooks = async () => {
    try {
        const booksList = await pool.query('SELECT id, name, author, publicationyear FROM pendingbooks')
        return booksList.rows
    } catch (error) {
        console.error(error)
    }
}

const getOneBook = async (id: number) => {
    try {
        const serachedBook = await pool.query('SELECT * FROM pendingBooks WHERE id = $1', [id])
        return serachedBook.rows[0]
    } catch (error) {
        console.error(error)
    }
}

const postPedingBook = async (book: Book) => {
    const { name, author, publicationyear } = book
    try {
        const result = await pool.query('INSERT INTO pendingbooks (name, author, publicationYear) '
            + 'VALUES ($1, $2, $3);', [name, author, publicationyear]
        )
        return (result)

    } catch (error) {
        return error
    }
}

const deleteBook = async (id: number) => {
    try {
        const result = await pool.query('DELETE FROM pendingbooks WHERE id = $1 RETURNING *', [id])
        return result.rows
    } catch (error) {
        return error
    }
}

const updateBook = async (id: number, updatedBook: Book) => {
    const { name, author, publicationyear } = updatedBook
    try {
        const result = await pool.query('UPDATE pendingbooks SET name = $1, author = $2, publicationyear = $3 WHERE id = $4 RETURNING *', [name, author, publicationyear, id])
        return result

    } catch (error) {
        return error
    }
}

app.get('/books', async (req, res) => {
    const allBooks = await getAllPendingBooks()
    if (!allBooks) {
        const errorGettingBooks = new Error('Hubo un error al obtener los libros')
        res.status(500).json({ error: errorGettingBooks })
    }

    res.send(JSON.stringify(allBooks))
})

app.get('/book/:id', async (req, res) => {
    const bookId = Number(req.params.id)
    const gotBook = await getOneBook(bookId)
    if (!gotBook) {
        const errorGettingBook = new Error('No se encontro un libro con ese ID')
        res.status(404).json({ error: errorGettingBook })
    }
    res.send(JSON.stringify(gotBook))
})

app.post('/newBook',

    [
        body('author').isLength({ min: 3 }).withMessage('El campo de autor debe tener una cantidad mayor a tres digitos'),
        body('publicationyear').isInt({ min: 1 }).withMessage('El la fecha de publicación debe haber un número')
    ],
    async (req: Request, res: Response) => {

        try {
            const errors = validationResult(req)
            if (!errors.isEmpty()) {
                return res.status(400).json({ error: errors.array() })
            }
            const newBook = req.body
            await postPedingBook(newBook)
            return res.status(201).json({ mesagge: 'Libro añadido con éxito:' })
        } catch (error) {
            return res.status(500).json({ message: 'Hubo un error al añadir el libro' })
        }

    })

app.delete('/deleteBook/:id', async (req, res) => {
    try {
        const bookId = Number(req.params.id)
        await deleteBook(bookId)
        return res.status(200).json({ message: 'El libro fue elimando de manera exitosa' })
    } catch (error) {
        return res.status(500).json({ error: 'Hubo un error al eliminar el libro' + error })
    }
})

app.put('/book/:id',
    [
        body('author').isLength({ min: 3 }).withMessage('El campo de autor debe tener una cantidad mayor a tres digitos'),
        body('publicationyear').isInt({ min: 1 }).withMessage('El la fecha de publicación debe haber un número')
    ],
    async (req: Request, res: Response) => {
        try {
            validationResult(req)
            const bookId = Number(req.params.id)
            const modifiedBook = req.body
            await updateBook(bookId, modifiedBook)
            res.status(200).json({ message: 'El libro fue actualizado de forma exitosa: '})
        } catch (error) {
        res.status(500).json({ error: 'Error al actualizar el libro' + error })
        }
    }
)

app.listen(3000, () => {
    console.log('Corriendo servidor en puerto 3000')
})
