import { ActionIcon, Avatar, AvatarGroup, Card, Image, LoadingOverlay, SimpleGrid, Text, Title } from '@mantine/core';
import { RMPageBody } from '@railmapgen/mantine-components';
import clsx from 'clsx';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MdOpenInFull } from 'react-icons/md';
import type { TemplateEntry } from '../../package';
import { useRootSelector } from '../../redux';
import useTemplates from '../hooks/use-templates';
import useTranslatedName from '../hooks/use-translated-name';
import PreviewModal from './preview-modal';
import { getPreviewCanvases, getPreviewUrl } from './preview-utils';
import classes from './templates-grid.module.css';

interface TemplatesGridProps {
    selectedTemplate?: TemplateEntry;
    onTemplateSelect?: (value: TemplateEntry) => void;
}

export default function TemplatesGrid(props: TemplatesGridProps) {
    const { selectedTemplate, onTemplateSelect } = props;

    const { t } = useTranslation();
    const translateName = useTranslatedName();

    const { selectedCompany } = useRootSelector(state => state.app);
    const { templates } = useTemplates(selectedCompany);

    const [previewTemplate, setPreviewTemplate] = useState<TemplateEntry>();
    const previewCanvases = previewTemplate ? getPreviewCanvases(selectedCompany, previewTemplate.filename) : [];

    return (
        <RMPageBody>
            <LoadingOverlay
                visible={!templates.length}
                loaderProps={{ children: t('No templates available in selected company.') }}
            />
            <SimpleGrid
                cols={{ base: 1, xs: 2, sm: 3, md: 4, lg: 5, xl: 6 }}
                classNames={{ root: clsx(classes.grid, onTemplateSelect && classes.gridWithFooter) }}
            >
                {templates.map(template => {
                    const { filename, name, authors } = template;
                    const canvases = getPreviewCanvases(selectedCompany, filename);
                    const cardCanvas = canvases[0];
                    return (
                        <Card
                            key={filename}
                            className={clsx(classes.card, selectedTemplate === template && classes.selected)}
                            withBorder
                            onClick={() =>
                                onTemplateSelect ? onTemplateSelect(template) : setPreviewTemplate(template)
                            }
                        >
                            {cardCanvas && (
                                <Card.Section className={classes.previewSection}>
                                    <Image
                                        src={getPreviewUrl(selectedCompany, filename, cardCanvas)}
                                        alt={translateName(name)}
                                        fit="contain"
                                        loading="lazy"
                                        className={classes.previewImage}
                                    />
                                    {onTemplateSelect && (
                                        <ActionIcon
                                            variant="default"
                                            size="sm"
                                            className={classes.previewExpand}
                                            aria-label={t('Preview')}
                                            onClick={event => {
                                                event.stopPropagation();
                                                setPreviewTemplate(template);
                                            }}
                                        >
                                            <MdOpenInFull />
                                        </ActionIcon>
                                    )}
                                </Card.Section>
                            )}
                            <Card.Section px="sm" py="xs">
                                <Title size="h4">{translateName(name)}</Title>
                            </Card.Section>
                            <Text span>{t('Authors')}</Text>
                            <AvatarGroup>
                                {authors.map(author =>
                                    onTemplateSelect ? (
                                        <Avatar
                                            key={author}
                                            src={`https://github.com/${author}.png`}
                                            alt={author}
                                            name={author}
                                            title={author}
                                            color="initials"
                                        />
                                    ) : (
                                        <Avatar
                                            key={author}
                                            component="a"
                                            href={`https://github.com/railmapgen/rmg-templates/issues?q=is:issue+author:${author}`}
                                            target="_blank"
                                            src={`https://github.com/${author}.png`}
                                            alt={author}
                                            name={author}
                                            title={`${t('View all templates authored by')} ${author}`}
                                            color="initials"
                                            onClick={event => event.stopPropagation()}
                                        />
                                    )
                                )}
                            </AvatarGroup>
                        </Card>
                    );
                })}
            </SimpleGrid>
            {previewTemplate && (
                <PreviewModal
                    company={selectedCompany}
                    filename={previewTemplate.filename}
                    title={translateName(previewTemplate.name)}
                    canvases={previewCanvases}
                    authors={previewTemplate.authors}
                    opened={previewCanvases.length > 0}
                    onClose={() => setPreviewTemplate(undefined)}
                />
            )}
        </RMPageBody>
    );
}
