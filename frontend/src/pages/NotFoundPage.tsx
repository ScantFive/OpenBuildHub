import { Compass } from '@phosphor-icons/react';
import { Button, EmptyState } from '../components/ui';

export function NotFoundPage({ what = 'Страница' }: { what?: string }) {
  return (
    <EmptyState
      icon={<Compass />}
      title={`${what} не найдена`}
      description="Возможно, ссылка устарела или в адресе опечатка. Начните с каталога игр."
      action={
        <Button to="/" variant="primary">
          В каталог
        </Button>
      }
    />
  );
}
