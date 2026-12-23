import React from 'react';
import { Button, CollectionScreen, DateField, Group, ImageField, openLink, photoPart, Status, TextField } from '../../components/ui';
import { Book } from '../../types';
import { formatMoney, isUrl, toYmd } from '../../utils/format';

interface BookForm {
  title: string;
  author: string;
  description: string;
  price: string;
  purchaseUrl: string;
  pages: string;
  language: string;
  genre: string;
  ISBN: string;
  publishedDate: string;
  photo: string | null;
}

function stockOf(book: Book) {
  const left = book.stock?.available;
  if (left === undefined) return undefined;
  if (left <= 0) return <Status label="Sold out" tone="error" />;
  if (left < 10) return <Status label={`Only ${left} left`} tone="warning" />;
  return <Status label={`${left} in stock`} tone="success" />;
}

/** People copy it with dashes and spaces, the server keeps digits only. */
const isbnOf = (form: { ISBN: string }) => form.ISBN.replace(/[\s-]/g, '');

const inStock = (book: Book) => (book.stock?.available || 0) > 0;

export function BooksScreen() {
  return (
    <CollectionScreen<Book, BookForm>
      module="books"
      endpoint="/allbooks"
      one="book"
      many="books"
      icon="book-open-page-variant-outline"
      nameOf={(book) => book.title}
      searchOf={(book) => `${book.title} ${book.author} ${book.genre || ''} ${book.language || ''} ${book.ISBN || ''}`}
      searchHint="Search by title or author"
      filters={[
        { id: 'all', label: 'All', test: () => true },
        { id: 'in', label: 'In stock', test: inStock },
        { id: 'out', label: 'Out of stock', test: (book) => !inStock(book) },
      ]}
      rowOf={(book) => ({
        title: book.title,
        image: book.coverImage,
        lines: [book.author, [formatMoney(book.price), book.language].filter(Boolean).join(' · ')],
        status: stockOf(book),
      })}
      blank={() => ({ title: '', author: '', description: '', price: '', purchaseUrl: '', pages: '', language: '', genre: '', ISBN: '', publishedDate: '', photo: null })}
      toForm={(book) => ({
        title: book.title || '',
        author: book.author || '',
        description: book.description || '',
        price: book.price?.toString() || '',
        purchaseUrl: book.purchaseUrl || '',
        pages: book.pages?.toString() || '',
        language: book.language || '',
        genre: book.genre || '',
        ISBN: book.ISBN || '',
        publishedDate: toYmd(book.publishedDate),
        photo: null,
      })}
      rules={(form) => ({
        title: form.title.trim().length < 3 && 'Give the book a title.',
        author: form.author.trim().length < 3 && 'Say who wrote it.',
        description: form.description.trim().length < 10 && 'Describe the book in a line or two.',
        language: !form.language.trim() && 'Say which language it is in.',
        genre: !form.genre.trim() && 'Say what it is about, such as Vedanta.',
        ISBN: isbnOf(form).length !== 13 && 'Enter the 13 digits printed above the barcode.',
        publishedDate: !form.publishedDate && 'Choose the date it was published.',
        price: !form.price.trim() ? 'Enter the price in rupees.' : !(Number(form.price) > 0) && 'Use numbers only, such as 350.',
        pages: !(Number(form.pages) > 0) && 'Use numbers only, such as 240.',
        purchaseUrl: !!form.purchaseUrl.trim() && !isUrl(form.purchaseUrl) && 'Links start with https://',
      })}
      toBody={(form, book) => {
        const stockIn = book?.stock?.stockIn ?? 0;
        const soldOut = book?.stock?.soldOut ?? 0;
        const body = new FormData();
        body.append('title', form.title);
        body.append('author', form.author);
        body.append('description', form.description);
        body.append('price', form.price);
        if (form.purchaseUrl) body.append('purchaseUrl', form.purchaseUrl.trim());
        if (form.pages) body.append('pages', form.pages);
        if (form.language) body.append('language', form.language);
        if (form.genre) body.append('genre', form.genre);
        if (form.ISBN) body.append('ISBN', isbnOf(form));
        if (form.publishedDate) body.append('publishedDate', form.publishedDate);
        // Stock is not edited here, so what is already recorded is sent back unchanged.
        body.append('stock[stockIn]', String(stockIn));
        body.append('stock[soldOut]', String(soldOut));
        body.append('stock[available]', String(book?.stock?.available ?? Math.max(stockIn - soldOut, 0)));
        body.append('stock[lastUpdated]', new Date().toISOString());
        if (form.photo) body.append('coverImage', photoPart(form.photo));
        return body;
      }}
      note="Appears in the app and on the website as soon as you save."
      createdText="Book published"
      fields={(form, book, locked) => (
        <>
          <Group>
            <TextField label="Title" required value={form.values.title} onChange={(v) => form.set('title', v)} error={form.errors.title} locked={locked} />
            <TextField label="Author" required value={form.values.author} onChange={(v) => form.set('author', v)} error={form.errors.author} locked={locked} />
            <TextField label="Price in rupees" required value={form.values.price} onChange={(v) => form.set('price', v)} error={form.errors.price} keyboardType="numeric" locked={locked} />
            <TextField label="Description" required multiline value={form.values.description} onChange={(v) => form.set('description', v)} error={form.errors.description} locked={locked} />
            <ImageField label="Cover" picked={form.values.photo} current={book?.coverImage} onPick={(v) => form.set('photo', v)} aspect={4 / 3} locked={locked} />
          </Group>
          <Group title="Where to buy" text="The app only shows this link. It does not sell the book.">
            <TextField label="Shop link" value={form.values.purchaseUrl} onChange={(v) => form.set('purchaseUrl', v)} error={form.errors.purchaseUrl} placeholder="https://" keyboardType="url" autoCapitalize="none" autoCorrect={false} locked={locked} />
            {book?.purchaseUrl ? <Button title="Open the shop page" icon="open-in-new" variant="secondary" onPress={() => openLink(book.purchaseUrl as string)} /> : null}
          </Group>
          <Group title="Book details">
            <TextField label="Language" required value={form.values.language} onChange={(v) => form.set('language', v)} error={form.errors.language} locked={locked} />
            <TextField label="Subject" required value={form.values.genre} onChange={(v) => form.set('genre', v)} error={form.errors.genre} locked={locked} />
            <TextField label="Number of pages" required value={form.values.pages} onChange={(v) => form.set('pages', v)} error={form.errors.pages} keyboardType="number-pad" locked={locked} />
            <TextField label="ISBN" required value={form.values.ISBN} onChange={(v) => form.set('ISBN', v)} error={form.errors.ISBN} hint="13 digits, printed above the barcode." keyboardType="number-pad" locked={locked} />
            <DateField label="Published on" required value={form.values.publishedDate} onChange={(v) => form.set('publishedDate', v)} error={form.errors.publishedDate} locked={locked} />
          </Group>
        </>
      )}
    />
  );
}
