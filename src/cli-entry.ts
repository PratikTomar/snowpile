import { main } from './term/cli';

main().catch((err) => {
  process.stdout.write('\x1b[0m\x1b[?25h\x1b[?1049l');
  console.error(err);
  process.exit(1);
});
